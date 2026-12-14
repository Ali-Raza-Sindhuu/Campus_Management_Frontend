import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import * as api from './api';

export const useHome = () => useQuery({ queryKey: ['public', 'home'], queryFn: ({ signal }) => api.fetchHome(signal) });
export const usePosts = (params) => useQuery({ queryKey: ['public', 'posts', params], queryFn: ({ signal }) => api.fetchPosts(params, signal), placeholderData: keepPreviousData });
export const usePost = (slug) => useQuery({ queryKey: ['public', 'post', slug], queryFn: ({ signal }) => api.fetchPost(slug, signal) });
export const useCmsPage = (slug) => useQuery({ queryKey: ['public', 'page', slug], queryFn: ({ signal }) => api.fetchPage(slug, signal) });
export const useFaqs = () => useQuery({ queryKey: ['public', 'faqs'], queryFn: ({ signal }) => api.fetchFaqs(signal) });
export const useLeadership = () => useQuery({ queryKey: ['public', 'leadership'], queryFn: ({ signal }) => api.fetchLeadership(signal) });
export const useSendContactMessage = () => useMutation({ mutationFn: api.sendContactMessage });
