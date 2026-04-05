export interface UserStats {
	wins: number
	losses: number
	rank: number
}

export interface RecentActivity {
	id: number
	type: string
	message: string
	time: string
}
