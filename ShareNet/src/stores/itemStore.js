import { create } from 'zustand';
import api from '../lib/axios';

const useItemStore = create((set, get) => ({
    items: [],
    myItems: [],
    recommendations: [],
    currentItem: null,
    isLoading: false,
    filters: {
        category: '',
        mode: '',
        priceMin: '',
        priceMax: '',
        search: ''
    },

    setFilters: (filters) => set({ filters: { ...get().filters, ...filters } }),

    browsePage: 1,
    browsePages: 0,
    browseError: '',
    fetchItems: async (page = 1) => {
        const browseTicket = Symbol();
        set({ browseTicket, isLoading: true, browseError: '', browsePage: page });
        try {
            const params = { page };
            for (const [key, value] of Object.entries(get().filters)) {
                if (value !== '' && value != null) params[key] = value;
            }
            const response = await api.get('/items', { params });
            const result = response.data.data;
            if (get().browseTicket === browseTicket) {
                set({ items: result.items, browsePages: result.pagination.pages, isLoading: false });
            }
        } catch (error) {
            if (get().browseTicket === browseTicket) {
                set({ browseError: error.response?.data?.message || 'Could not load listings', items: [], browsePages: 0, isLoading: false });
            }
        }
    },
    fetchMyItems: async () => {
        set({ isLoading: true });
        try {
            const response = await api.get('/items/my-items');
            const data = response.data.data;
            set({ myItems: data.items || data || [], isLoading: false });
        } catch (error) {
            set({ myItems: [], isLoading: false });
        }
    },

    fetchItem: async (id) => {
        const ticket = Symbol();
        set({ ticket, isLoading: true, currentItem: null });
        try {
            const result = await api.get('/items/' + id);
            if (get().ticket === ticket) set({ currentItem: result.data.data });
            return result.data.data;
        } finally {
            if (get().ticket === ticket) set({ isLoading: false });
        }
    },

    createItem: async (formData) => {
        const response = await api.post('/items', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        set({ myItems: [...get().myItems, response.data.data] });
        return response.data;
    },

    updateItem: async (id, data) => {
        const response = await api.patch(`/items/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } });
        const updated = response.data.data;
        set({
            myItems: get().myItems.map(item => item._id === id ? updated : item),
            currentItem: get().currentItem?._id === id ? updated : get().currentItem
        });
        return response.data;
    },

    deleteItem: async (id) => {
        await api.delete(`/items/${id}`);
        set({ myItems: get().myItems.filter(item => item._id !== id) });
    },

    fetchRecommendations: async () => {
        try {
            const response = await api.get('/items/recommendations');
            set({ recommendations: response.data.data || [] });
        } catch (error) {
            set({ recommendations: [] });
        }
    },

    toggleAvailability: async (id) => {
        const response = await api.patch(`/items/${id}/availability`);
        const updated = response.data.data;
        set({
            myItems: get().myItems.map(item => item._id === id ? updated : item)
        });
        return response.data;
    }
}));

export default useItemStore;
