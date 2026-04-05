export type Side = 'left' | 'right' | 'both'

export interface PlayerInfo {
	name: string
	avatar: string | null
}

export type GameMode = 'local' | 'ai' | 'remote' | 'tournament';
export type RestartableMode = 'local' | 'ai'
