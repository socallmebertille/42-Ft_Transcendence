export type User = {
  id: number;
  pseudo: string;
  email: string;
  password_hash: string;
  two_fa_secret: string;
  is_2fa_enabled: boolean;
  created_at: string;
  favorite_language: string;
  avatar_url: string;
};

export type PublicUser = {
  id: number;
  pseudo: string;
  email: string;
  avatar_url: string;
  favorite_language: string;
  created_at: string;
  is_2fa_enabled: boolean;
};

const BASE_URL = process.env.PUBLIC_URL;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    pseudo: user.pseudo,
    email: user.email,
    favorite_language: user.favorite_language,
    avatar_url: user.avatar_url || `${BASE_URL}/static/avatars/no_picture_profile.png`,
    created_at: user.created_at,
    is_2fa_enabled: user.is_2fa_enabled,
  };
}