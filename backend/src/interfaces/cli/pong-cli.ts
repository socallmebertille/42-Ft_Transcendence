#!/usr/bin/env node
import { Command } from 'commander';
import axios from 'axios';

const program = new Command();
const HOST = process.env.HOST;
const API_BASE_URL = `http://${HOST}:4000/api`;

program
  .name('pong-cli')
  .description('CLI to interact with the Pong game API')
  .version('1.0.0');

program.command('create')
  .description('Create a new game')
  .argument('<mode>', 'Game mode (local, remote, ai)')
  .action(async (mode) => {
    try {
      const { data } = await axios.post(`${API_BASE_URL}/game/create`, { mode });
      console.log('Game created successfully:');
      console.log(data);
    } catch (error: any) {
      console.error('Error creating game:', error.response?.data || error.message);
    }
  });

program.command('status')
    .description("Get a game's status")
    .argument('<gameId>', 'The ID of the game')
    .action(async (gameId) => {
        try {
            const { data } = await axios.get(`${API_BASE_URL}/game/${gameId}`);
            console.log('Game Status:');
            console.log(data);
        } catch (error: any) {
            console.error('Error fetching game status:', error.response?.data || error.message);
        }
    });

program.command('move')
    .description("Move a player's paddle")
    .argument('<gameId>', 'The ID of the game')
    .argument('<playerId>', 'The ID of the player')
    .argument('<direction>', 'Direction to move (up, down, stop)')
    .action(async (gameId, playerId, direction) => {
        try {
            const { data } = await axios.post(`${API_BASE_URL}/game/${gameId}/move`, { playerId, direction });
            console.log('Move command sent:');
            console.log(data);
        } catch (error: any) {
            console.error('Error sending move command:', error.response?.data || error.message);
        }
    });

program.command('pause')
    .description('Pause a game')
    .argument('<gameId>', 'The ID of the game')
    .action(async (gameId) => {
        try {
            const { data } = await axios.post(`${API_BASE_URL}/game/${gameId}/pause`);
            console.log('Game paused:');
            console.log(data);
        } catch (error: any) {
            console.error('Error pausing game:', error.response?.data || error.message);
        }
    });

program.command('resume')
    .description('Resume a game')
    .argument('<gameId>', 'The ID of the game')
    .action(async (gameId) => {
        try {
            const { data } = await axios.post(`${API_BASE_URL}/game/${gameId}/resume`);
            console.log('Game resumed:');
            console.log(data);
        } catch (error: any) {
            console.error('Error resuming game:', error.response?.data || error.message);
        }
    });

program.parse(process.argv);
