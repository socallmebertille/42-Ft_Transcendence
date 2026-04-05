import { FastifyInstance } from "fastify";
import path from "path";
import fs from "fs";
import { signupSchema, loginSchema } from "../schemas/userSchema";
import { authenticator } from "otplib";
import { db } from "../../../infrastructure/db";
import bcrypt from "bcrypt";
import { User, toPublicUser } from "../models/user";
import { usersCreatedCounter } from "../../../infrastructure/metrics";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.PUBLIC_URL;

export default async function authRoutes(app: FastifyInstance) {
  /*---------------------------------------------------------------------------------------------------*/
  /*                                       Route d'inscription                                         */
  /*---------------------------------------------------------------------------------------------------*/

  // Route d'inscription avec gestion de multipart/form-data (avatar upload)
  app.post("/auth/signup", async (req, reply) => {
    // On récupère les parties du formulaire (textes + fichiers)
    const parts = req.parts();

    // Variables pour stocker les champs reçus
    let pseudo = "";
    let email = "";
    let password = "";
    let favorite_language = "en";
    let avatar_url = "";

    // Lecture des champs un par un (file + field)
    for await (const part of parts) {
      // 🔹 Si c'est un fichier et qu'il s'appelle "avatar"
      if (
        part.type === "file" &&
        part.fieldname === "avatar" &&
        part.filename
      ) {
        // Génère un nom unique pour le fichier
        const extension = path.extname(part.filename);
        const filename = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(2)}${extension}`;
        const filepath = path.join(
          __dirname,
          "../../../..",
          "public",
          "avatars",
          filename
        );

        // Crée le dossier s'il n'existe pas
        fs.mkdirSync(path.dirname(filepath), { recursive: true });

        // Sauvegarde le fichier localement
        const writeStream = fs.createWriteStream(filepath);
        await part.file.pipe(writeStream);

        // Stocke l'URL publique de l'image
        avatar_url = `${BASE_URL}/static/avatars/${filename}`;
      }

      // 🔹 Si c'est un champ texte
      else if (part.type === "field") {
        if (part.fieldname === "pseudo") pseudo = part.value as string;
        if (part.fieldname === "email") email = part.value as string;
        if (part.fieldname === "password") password = part.value as string;
        if (part.fieldname === "favorite_language")
          favorite_language = part.value as string;
      }
    }
    const data = {
      pseudo,
      email,
      password,
      favorite_language,
      avatar_url,
    };

    const parsed = signupSchema.safeParse(data);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.issues[0].message });
    }
    ({ pseudo, email, password, favorite_language } = parsed.data as {
      pseudo: string;
      email: string;
      password: string;
      favorite_language: string;
    });

    // 🚫 Validation minimale (tu pourras ajouter Zod si tu veux plus tard)
    if (!pseudo || !email || !password) {
      return reply.status(400).send({ error: "Missing required fields." });
    }

    try {
      // 🔍 Vérifie si l'email existe déjà
      const checkEmail = db
        .prepare("SELECT 1 FROM users WHERE email = ?")
        .get(email);
      if (checkEmail) {
        return reply.status(409).send({ error: "Email already in use." });
      }

      // 🔍 Vérifie si le pseudo est déjà pris
      const checkPseudo = db
        .prepare("SELECT 1 FROM users WHERE pseudo = ?")
        .get(pseudo);
      if (checkPseudo) {
        return reply.status(409).send({ error: "Pseudo already in use." });
      }

      // 🔐 Hash du mot de passe + génération du secret 2FA
      const password_hash = await bcrypt.hash(password, 10);
      const two_fa_secret = authenticator.generateSecret();

      // 🖼️ Si aucun avatar n’a été uploadé, on met une image par défaut
      const finalAvatar =
        avatar_url || `${BASE_URL}/static/avatars/no_picture_profile.png`;

      // 📥 Insertion de l'utilisateur dans la base
      const result = db
        .prepare(
          `
        INSERT INTO users (pseudo, email, password_hash, two_fa_secret, favorite_language, avatar_url)
        VALUES (?, ?, ?, ?, ?, ?)
        `
        )
        .run(
          pseudo,
          email,
          password_hash,
          two_fa_secret,
          favorite_language,
          finalAvatar
        );

      // 🔁 Récupère l'utilisateur juste inséré
      const insertedUser = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(result.lastInsertRowid) as User;

      // ✅ Réponse finale avec l'utilisateur public
      usersCreatedCounter.inc(); // Incrémente le compteur d'utilisateurs créés
      return reply.status(201).send({
        msg: "User created successfully!",
        user: toPublicUser(insertedUser),
      });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ error: "Internal server error." });
    }
  });

  /*---------------------------------------------------------------------------------------------------*/
  /*                                        Route de connexion                                         */
  /*---------------------------------------------------------------------------------------------------*/

  app.post("/auth/login", async (req, reply) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.issues[0].message });
    }

    const { login, password } = parsed.data;

    try {
      const user = db
        .prepare(
          `
            SELECT * FROM users WHERE email = ? OR pseudo = ?
            `
        )
        .get(login, login) as User;

      if (!user) {
        return reply.status(401).send({ error: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return reply.status(401).send({ error: "Invalid credentials" });
      }

      // ➕ Ajoute une vérification 2FA
      if (user.is_2fa_enabled) {
        // Génère un token temporaire pour la vérif 2FA
        const tempToken = app.jwt.sign(
          { id: user.id, pseudo: user.pseudo, is_temp: true },
          { expiresIn: "5m" } // token temporaire valable 5 minutes
        );

        return reply.send({
          msg: "2FA required",
          requires_2fa: true,
          temp_token: tempToken,
        });
      }

      // Pas de 2FA activé, login normal
      const token = app.jwt.sign({ id: user.id, pseudo: user.pseudo });
      return reply.send({
        msg: "Login successful",
        token,
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  /*---------------------------------------------------------------------------------------------------*/
  /*                        Route de vérification de l'utilisateur connecté                            */
  /*---------------------------------------------------------------------------------------------------*/

  // Route protégée : retourne les infos de l'utilisateur connecté
  app.get("/auth/me", { preHandler: app.authenticate }, async (req, reply) => {
    const userId = req.user.id;

    const user = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(userId) as User;

    if (!user) {
      return reply.status(404).send({ error: "User not found" });
    }

    // Ajout : récupération des stats et de l'historique
    const statsRow = db
      .prepare("SELECT * FROM user_stats WHERE user_id = ?")
      .get(userId);
    let stats = undefined;
    if (statsRow) {
      stats = {
        ...statsRow,
        last_matches: statsRow.last_matches
          ? JSON.parse(statsRow.last_matches)
          : [],
      };
    }

    return reply.send({
      user: toPublicUser(user),
      stats,
    });
  });

  /*---------------------------------------------------------------------------------------------------*/
  /*                                    Update de User Data.                                           */
  /*---------------------------------------------------------------------------------------------------*/

  app.put(
    "/user/update",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const parts = req.parts();
      const userId = req.user.id;

      let pseudo: string | undefined;
      let password: string | undefined;
      let favorite_language: string | undefined;
      let is_2fa_enabled: boolean | undefined;
      let avatar_url: string | undefined;

      for await (const part of parts) {
        if (
          part.type === "file" &&
          part.fieldname === "avatar" &&
          part.filename
        ) {
          const extension = path.extname(part.filename);
          const filename = `${Date.now()}-${Math.random()
            .toString(36)
            .substring(2)}${extension}`;
          const filepath = path.join(
            __dirname,
            "../../../..",
            "public",
            "avatars",
            filename
          );
          fs.mkdirSync(path.dirname(filepath), { recursive: true });

          const writeStream = fs.createWriteStream(filepath);
          await part.file.pipe(writeStream);
          avatar_url = `${BASE_URL}/static/avatars/${filename}`;
        }

        if (part.type === "field") {
          if (part.fieldname === "pseudo") pseudo = part.value;
          if (part.fieldname === "password") password = part.value;
          if (part.fieldname === "favorite_language")
            favorite_language = part.value;
          if (part.fieldname === "is_2fa_enabled")
            is_2fa_enabled = part.value === "1";
        }
      }

      try {
        const user = db
          .prepare("SELECT * FROM users WHERE id = ?")
          .get(userId) as User;
        if (!user) return reply.status(404).send({ error: "User not found" });

        const updatedUser = {
          pseudo: pseudo ?? user.pseudo,
          password_hash: password
            ? await bcrypt.hash(password, 10)
            : user.password_hash,
          favorite_language: favorite_language ?? user.favorite_language,
          is_2fa_enabled: is_2fa_enabled ?? user.is_2fa_enabled,
          avatar_url: avatar_url ?? user.avatar_url,
        };

        db.prepare(
          `
        UPDATE users
        SET pseudo = ?, password_hash = ?, favorite_language = ?, is_2fa_enabled = ?, avatar_url = ?
        WHERE id = ?
        `
        ).run(
          updatedUser.pseudo,
          updatedUser.password_hash,
          updatedUser.favorite_language,
          updatedUser.is_2fa_enabled ? 1 : 0,
          updatedUser.avatar_url,
          userId
        );

        const finalUser = db
          .prepare("SELECT * FROM users WHERE id = ?")
          .get(userId) as User;
        return reply.send({
          msg: "User updated",
          user: toPublicUser(finalUser),
        });
      } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: "Failed to update user" });
      }
    }
  );

  /*---------------------------------------------------------------------------------------------------*/
  /*                                              2FA                                                  */
  /*---------------------------------------------------------------------------------------------------*/

  app.get(
    "/auth/2fa/setup",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const userId = req.user.id;
      const user = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(userId) as User;

      if (!user) {
        return reply.status(404).send({ error: "User not found" });
      }

      if (user.is_2fa_enabled) {
        return reply.status(400).send({ error: "2FA is already enabled" });
      }

      const secret = authenticator.generateSecret();
      const otpauthUrl = authenticator.keyuri(
        user.pseudo,
        "Transcendence",
        secret
      );

      // Met à jour l'utilisateur avec le secret 2FA
      db.prepare("UPDATE users SET two_fa_secret = ? WHERE id = ?").run(
        secret,
        userId
      );

      return reply.send({
        otpauthUrl,
        secret,
        message:
          "2FA setup initiated. Scan the QR code with your authenticator app.",
      });
    }
  );

  app.post(
    "/auth/2fa/verify",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const { code } = req.body;
      const userId = req.user.id;

      const user = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(userId) as User;
      if (!user || !user.two_fa_secret) {
        return reply
          .status(400)
          .send({ error: "2FA not initialized or user not found" });
      }

      const isValid = authenticator.check(code, user.two_fa_secret);

      if (!isValid) {
        return reply.status(401).send({ error: "Invalid 2FA code" });
      }

      // Marque le 2FA comme activé
      db.prepare("UPDATE users SET is_2fa_enabled = 1 WHERE id = ?").run(
        userId
      );

      return reply.send({
        success: true,
        message: "2FA verified and enabled.",
      });
    }
  );

  app.post(
    "/auth/2fa/disable",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const userId = req.user.id;

      db.prepare(
        "UPDATE users SET is_2fa_enabled = 0, two_fa_secret = NULL WHERE id = ?"
      ).run(userId);

      return reply.send({ success: true, message: "2FA has been disabled." });
    }
  );

  app.post("/auth/2fa/login", async (req, reply) => {
    const { code } = req.body;
    try {
      const decoded = app.jwt.verify(
        req.headers.authorization?.replace("Bearer ", "") || ""
      );
      if (!decoded || !decoded.is_temp) {
        return reply.status(401).send({ error: "Invalid or expired token" });
      }

      const userId = decoded.id;
      const user = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(userId) as User;

      if (!user || !user.is_2fa_enabled || !user.two_fa_secret) {
        return reply.status(400).send({ error: "2FA not configured properly" });
      }

      const isValid = authenticator.check(code, user.two_fa_secret);
      if (!isValid) {
        return reply.status(401).send({ error: "Invalid 2FA code" });
      }

      // Code correct, retourne le vrai token
      const token = app.jwt.sign({ id: user.id, pseudo: user.pseudo });
      return reply.send({
        msg: "2FA login successful",
        token,
        user: toPublicUser(user),
      });
    } catch (err) {
      console.error(err);
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /*---------------------------------------------------------------------------------------------------*/
  /*                                    DELETE User Data.                                              */
  /*---------------------------------------------------------------------------------------------------*/

  app.delete(
    "/user/delete",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const userId = req.user.id;

      try {
        // Vérifie si l'utilisateur existe
        const user = db
          .prepare("SELECT * FROM users WHERE id = ?")
          .get(userId) as User;
        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Supprime l'utilisateur
        db.prepare("DELETE FROM users WHERE id = ?").run(userId);

        return reply.send({
          success: true,
          message: "User deleted successfully",
        });
      } catch (err) {
        console.error("Error deleting user:", err);
        return reply.status(500).send({ error: "Failed to delete user" });
      }
    }
  );

  /*---------------------------------------------------------------------------------------------------*/
  /*                                    ANONYMIZE User Data (GDPR)                                     */
  /*---------------------------------------------------------------------------------------------------*/

  app.post(
    "/user/anonymize",
    { preHandler: app.authenticate },
    async (req, reply) => {
      const userId = req.user.id;

      try {
        const user = db
          .prepare("SELECT * FROM users WHERE id = ?")
          .get(userId) as User | undefined;

        if (!user) {
          return reply.status(404).send({ error: "User not found" });
        }

        // Déjà anonymisé ? (heuristique simple)
        if (user.email?.endsWith("@example.invalid")) {
          return reply.send({
            success: true,
            message: "User already anonymized.",
            user: toPublicUser(user),
          });
        }

        // Suffixe suffisamment unique pour pseudo/email (sans crypto)
        const suffix = `${userId}-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;

        const anonPseudo = `anon_${suffix}`;
        const anonEmail = `anon_${suffix}@example.invalid`;

        // On "casse" l'auth par mot de passe : on stocke un hash d'une valeur jetable
        const anonPasswordHash = await bcrypt.hash(
          `${userId}:${Date.now()}:${Math.random()}`,
          12 // cost factor
        );

        // Avatar par défaut
        const defaultAvatar = `${BASE_URL}/static/avatars/no_picture_profile.png`;

        // (Optionnel) supprimer l'ancien avatar local si c'était un fichier du serveur
        try {
          if (
            user.avatar_url &&
            user.avatar_url !== defaultAvatar &&
            user.avatar_url.startsWith(`${BASE_URL}/static/`)
          ) {
            const publicRoot = path.join(__dirname, "../../../..", "public");
            const rel = user.avatar_url.replace(`${BASE_URL}/static/`, "");
            const abs = path.join(publicRoot, rel);
            if (fs.existsSync(abs)) fs.unlinkSync(abs);
          }
        } catch {
          // on ignore toute erreur de nettoyage d'avatar
        }

        db.prepare(
          `
        UPDATE users
        SET pseudo = ?, email = ?, password_hash = ?, avatar_url = ?,
            is_2fa_enabled = 0, two_fa_secret = NULL
        WHERE id = ?
      `
        ).run(anonPseudo, anonEmail, anonPasswordHash, defaultAvatar, userId);

        const finalUser = db
          .prepare("SELECT * FROM users WHERE id = ?")
          .get(userId) as User;

        return reply.send({
          success: true,
          message: "User anonymized successfully.",
          user: toPublicUser(finalUser),
        });
      } catch (err) {
        console.error("Error anonymizing user:", err);
        return reply.status(500).send({ error: "Failed to anonymize user" });
      }
    }
  );
  /*---------------------------------------------------------------------------------------------------*/
  /*                                            CHECK 2FA                                              */
  /*---------------------------------------------------------------------------------------------------*/
  app.post("/auth/check-2fa", async (req, reply) => {
    const { login } = req.body;

    try {
      const user = db
        .prepare(
          `
          SELECT is_2fa_enabled FROM users
          WHERE email = ? OR pseudo = ?
        `
        )
        .get(login, login) as { is_2fa_enabled: number } | undefined;

      if (!user) {
        return reply.status(404).send({ result: false });
      }

      return reply.send({ result: Boolean(user.is_2fa_enabled) });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ result: false });
    }
  });
}
