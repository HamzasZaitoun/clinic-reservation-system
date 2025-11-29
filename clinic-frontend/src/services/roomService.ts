import api, { handleApiResponse } from '../utils/api';

export const roomService = {
    // Get all rooms
    async getRooms(): Promise<any[]> {
        try {
            console.log('🔄 Fetching rooms...');
            const response = await api.get('/resources/rooms');
            const result = handleApiResponse(response);
            console.log('✅ Rooms fetched successfully');
            return result.rooms || result;
        } catch (error: any) {
            console.error('❌ Failed to fetch rooms:', error);
            throw error;
        }
    },

    // Create room
    async createRoom(roomData: { name: string; description?: string }): Promise<any> {
        try {
            console.log('🔄 Creating room...');
            const response = await api.post('/resources/rooms', roomData);
            const result = handleApiResponse(response);
            console.log('✅ Room created successfully');
            return result;
        } catch (error: any) {
            console.error('❌ Failed to create room:', error);
            throw error;
        }
    },

    // Update room
    async updateRoom(roomId: number, roomData: { name?: string; description?: string; is_available?: boolean }): Promise<any> {
        try {
            console.log('🔄 Updating room...');
            const response = await api.put(`/resources/rooms/${roomId}`, roomData);
            const result = handleApiResponse(response);
            console.log('✅ Room updated successfully');
            return result;
        } catch (error: any) {
            console.error('❌ Failed to update room:', error);
            throw error;
        }
    },

    // Delete room
    async deleteRoom(roomId: number): Promise<any> {
        try {
            console.log('🔄 Deleting room...');
            const response = await api.delete(`/resources/rooms/${roomId}`);
            const result = handleApiResponse(response);
            console.log('✅ Room deleted successfully');
            return result;
        } catch (error: any) {
            console.error('❌ Failed to delete room:', error);
            throw error;
        }
    },
};
