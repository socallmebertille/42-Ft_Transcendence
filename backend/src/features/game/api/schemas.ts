// backend/src/features/game/api/schemas.ts

export const createGameSchema = {
    body: {
        type: 'object',
        required: ['mode'],
        properties: {
            mode: { type: 'string', enum: ['local', 'ai', 'remote'] }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                gameId: { type: 'string' },
                mode: { type: 'string' },
                player: { type: 'string', enum: ['left', 'right'] },
                playerId: { type: 'string' }
            }
        }
    }
};

export const joinGameSchema = {
    body: {
        type: 'object',
        required: ['gameId', 'playerId'],
        properties: {
            gameId: { type: 'string' },
            playerId: { type: 'string' }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                message: { type: 'string' }
            }
        }
    }
};

export const movePlayerSchema = {
    params: {
        type: 'object',
        properties: {
            gameId: { type: 'string' }
        }
    },
    body: {
        type: 'object',
        required: ['playerId', 'direction'],
        properties: {
            playerId: { type: 'string' },
            direction: { type: 'string', enum: ['up', 'down', 'stop'] }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                message: { type: 'string' }
            }
        }
    }
};

export const gameParamsSchema = {
    params: {
        type: 'object',
        properties: {
            gameId: { type: 'string' }
        }
    }
};

export const pauseGameSchema = {
    params: gameParamsSchema.params,
    response: {
        200: {
            type: 'object',
            properties: {
                message: { type: 'string' }
            }
        }
    }
};

export const resumeGameSchema = {
    params: gameParamsSchema.params,
    response: {
        200: {
            type: 'object',
            properties: {
                message: { type: 'string' }
            }
        }
    }
};

export const leaveGameSchema = {
    params: gameParamsSchema.params,
    body: {
        type: 'object',
        required: ['playerId'],
        properties: {
            playerId: { type: 'string' }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                message: { type: 'string' }
            }
        }
    }
};

export const playerStatsSchema = {
    params: {
        type: 'object',
        properties: {
            playerId: { type: 'string' }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                success: { type: 'boolean' },
                stats: {
                    type: 'object',
                    properties: {
                        totalGames: { type: 'number' },
                        wins: { type: 'number' },
                        losses: { type: 'number' },
                        winRate: { type: 'number' },
                        gamesByMode: { type: 'object' }
                    }
                }
            }
        }
    }
};

export const playerHistorySchema = {
    params: {
        type: 'object',
        properties: {
            playerId: { type: 'string' }
        }
    },
    querystring: {
        type: 'object',
        properties: {
            limit: { type: 'string' }
        }
    },
    response: {
        200: {
            type: 'object',
            properties: {
                success: { type: 'boolean' },
                history: {
                    type: 'array',
                    items: { type: 'object' }
                }
            }
        }
    }
};
