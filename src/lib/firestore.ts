// Admin data for the admin pages. Every read and write runs on the server
// (src/lib/server/adminData.ts) through a server action that checks the signed-in
// admin's Firebase ID token, so the browser never talks to Firestore directly.
import { auth } from './firebase';
import { runAdminData } from './adminActions';
import type * as Server from './server/adminData';

export {
  mapPromotion,
  mapProduct,
  mapProject,
  mapBlogPost,
  isBlogPostPubliclyVisible,
  applyLineItemPromotions,
  generateSlug,
  mapJob,
  mapInvoice,
  mapTestimonial,
} from './firestoreShared';
export type {
  PromotionApplicationResult,
  GenerateInvoiceOptions,
  DailyCount,
  BlogViewStats,
  WebVitalsSummary,
  RevenueMonth,
  InvoiceSourceJob,
  CreateInvoiceFromJobInput,
  RecordInvoicePaymentInput,
} from './firestoreShared';

type ServerData = typeof Server;

async function call<K extends keyof ServerData>(action: K, args: unknown[]): Promise<Awaited<ReturnType<Extract<ServerData[K], (...a: never[]) => unknown>>>> {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error('Sign in again to continue.');
  const result = await runAdminData(token, action, args);
  if (!result.ok) throw new Error(result.error);
  return result.value as Awaited<ReturnType<Extract<ServerData[K], (...a: never[]) => unknown>>>;
}

export const getProducts = ((...args: unknown[]) => call('getProducts', args)) as ServerData['getProducts'];
export const getFeaturedProducts = ((...args: unknown[]) => call('getFeaturedProducts', args)) as ServerData['getFeaturedProducts'];
export const getProductsByVisibility = ((...args: unknown[]) => call('getProductsByVisibility', args)) as ServerData['getProductsByVisibility'];
export const getProductsByCategory = ((...args: unknown[]) => call('getProductsByCategory', args)) as ServerData['getProductsByCategory'];
export const getAllProductCategories = ((...args: unknown[]) => call('getAllProductCategories', args)) as ServerData['getAllProductCategories'];
export const getProductBySlug = ((...args: unknown[]) => call('getProductBySlug', args)) as ServerData['getProductBySlug'];
export const getProductById = ((...args: unknown[]) => call('getProductById', args)) as ServerData['getProductById'];
export const getAllProductsAdmin = ((...args: unknown[]) => call('getAllProductsAdmin', args)) as ServerData['getAllProductsAdmin'];
export const createProduct = ((...args: unknown[]) => call('createProduct', args)) as ServerData['createProduct'];
export const updateProduct = ((...args: unknown[]) => call('updateProduct', args)) as ServerData['updateProduct'];
export const deleteProduct = ((...args: unknown[]) => call('deleteProduct', args)) as ServerData['deleteProduct'];
export const getProjects = ((...args: unknown[]) => call('getProjects', args)) as ServerData['getProjects'];
export const getProjectById = ((...args: unknown[]) => call('getProjectById', args)) as ServerData['getProjectById'];
export const createProject = ((...args: unknown[]) => call('createProject', args)) as ServerData['createProject'];
export const updateProject = ((...args: unknown[]) => call('updateProject', args)) as ServerData['updateProject'];
export const deleteProject = ((...args: unknown[]) => call('deleteProject', args)) as ServerData['deleteProject'];
export const getActivePromotions = ((...args: unknown[]) => call('getActivePromotions', args)) as ServerData['getActivePromotions'];
export const getAllPromotions = ((...args: unknown[]) => call('getAllPromotions', args)) as ServerData['getAllPromotions'];
export const createPromotion = ((...args: unknown[]) => call('createPromotion', args)) as ServerData['createPromotion'];
export const updatePromotion = ((...args: unknown[]) => call('updatePromotion', args)) as ServerData['updatePromotion'];
export const getBlogPosts = ((...args: unknown[]) => call('getBlogPosts', args)) as ServerData['getBlogPosts'];
export const getFeaturedBlogPosts = ((...args: unknown[]) => call('getFeaturedBlogPosts', args)) as ServerData['getFeaturedBlogPosts'];
export const getBlogPostBySlug = ((...args: unknown[]) => call('getBlogPostBySlug', args)) as ServerData['getBlogPostBySlug'];
export const getAllBlogPostsAdmin = ((...args: unknown[]) => call('getAllBlogPostsAdmin', args)) as ServerData['getAllBlogPostsAdmin'];
export const createBlogPost = ((...args: unknown[]) => call('createBlogPost', args)) as ServerData['createBlogPost'];
export const updateBlogPost = ((...args: unknown[]) => call('updateBlogPost', args)) as ServerData['updateBlogPost'];
export const deleteBlogPost = ((...args: unknown[]) => call('deleteBlogPost', args)) as ServerData['deleteBlogPost'];
export const getNextJobNumber = ((...args: unknown[]) => call('getNextJobNumber', args)) as ServerData['getNextJobNumber'];
export const getJobs = ((...args: unknown[]) => call('getJobs', args)) as ServerData['getJobs'];
export const getJob = ((...args: unknown[]) => call('getJob', args)) as ServerData['getJob'];
export const createJob = ((...args: unknown[]) => call('createJob', args)) as ServerData['createJob'];
export const updateJob = ((...args: unknown[]) => call('updateJob', args)) as ServerData['updateJob'];
export const deleteJob = ((...args: unknown[]) => call('deleteJob', args)) as ServerData['deleteJob'];
export const getJobStats = ((...args: unknown[]) => call('getJobStats', args)) as ServerData['getJobStats'];
export const getNextInvoiceNumber = ((...args: unknown[]) => call('getNextInvoiceNumber', args)) as ServerData['getNextInvoiceNumber'];
export const generateInvoice = ((...args: unknown[]) => call('generateInvoice', args)) as ServerData['generateInvoice'];
export const getBlogViewStats = ((...args: unknown[]) => call('getBlogViewStats', args)) as ServerData['getBlogViewStats'];
export const getWebVitalsSummary = ((...args: unknown[]) => call('getWebVitalsSummary', args)) as ServerData['getWebVitalsSummary'];
export const getProductAnalytics = ((...args: unknown[]) => call('getProductAnalytics', args)) as ServerData['getProductAnalytics'];
export const getProductEventTrend = ((...args: unknown[]) => call('getProductEventTrend', args)) as ServerData['getProductEventTrend'];
export const getRevenueByMonth = ((...args: unknown[]) => call('getRevenueByMonth', args)) as ServerData['getRevenueByMonth'];
export const getClients = ((...args: unknown[]) => call('getClients', args)) as ServerData['getClients'];
export const getClient = ((...args: unknown[]) => call('getClient', args)) as ServerData['getClient'];
export const createClient = ((...args: unknown[]) => call('createClient', args)) as ServerData['createClient'];
export const updateClient = ((...args: unknown[]) => call('updateClient', args)) as ServerData['updateClient'];
export const deleteClient = ((...args: unknown[]) => call('deleteClient', args)) as ServerData['deleteClient'];
export const getJobsByClientId = ((...args: unknown[]) => call('getJobsByClientId', args)) as ServerData['getJobsByClientId'];
export const getClientStats = ((...args: unknown[]) => call('getClientStats', args)) as ServerData['getClientStats'];
export const getLeads = ((...args: unknown[]) => call('getLeads', args)) as ServerData['getLeads'];
export const getLeadById = ((...args: unknown[]) => call('getLeadById', args)) as ServerData['getLeadById'];
export const getLeadByPhone = ((...args: unknown[]) => call('getLeadByPhone', args)) as ServerData['getLeadByPhone'];
export const createLead = ((...args: unknown[]) => call('createLead', args)) as ServerData['createLead'];
export const updateLead = ((...args: unknown[]) => call('updateLead', args)) as ServerData['updateLead'];
export const deleteLead = ((...args: unknown[]) => call('deleteLead', args)) as ServerData['deleteLead'];
export const getLeadConversionStats = ((...args: unknown[]) => call('getLeadConversionStats', args)) as ServerData['getLeadConversionStats'];
export const getInvoicesForJob = ((...args: unknown[]) => call('getInvoicesForJob', args)) as ServerData['getInvoicesForJob'];
export const getInvoiceSourceJobs = ((...args: unknown[]) => call('getInvoiceSourceJobs', args)) as ServerData['getInvoiceSourceJobs'];
export const createInvoiceFromJob = ((...args: unknown[]) => call('createInvoiceFromJob', args)) as ServerData['createInvoiceFromJob'];
export const recordInvoicePayment = ((...args: unknown[]) => call('recordInvoicePayment', args)) as ServerData['recordInvoicePayment'];
export const cancelInvoice = ((...args: unknown[]) => call('cancelInvoice', args)) as ServerData['cancelInvoice'];
export const getInvoices = ((...args: unknown[]) => call('getInvoices', args)) as ServerData['getInvoices'];
export const getInvoicesForJobs = ((...args: unknown[]) => call('getInvoicesForJobs', args)) as ServerData['getInvoicesForJobs'];
export const getInvoiceById = ((...args: unknown[]) => call('getInvoiceById', args)) as ServerData['getInvoiceById'];
export const createInvoice = ((...args: unknown[]) => call('createInvoice', args)) as ServerData['createInvoice'];
export const updateInvoice = ((...args: unknown[]) => call('updateInvoice', args)) as ServerData['updateInvoice'];
export const saveInvoiceDetails = ((...args: unknown[]) => call('saveInvoiceDetails', args)) as ServerData['saveInvoiceDetails'];
export const deleteInvoice = ((...args: unknown[]) => call('deleteInvoice', args)) as ServerData['deleteInvoice'];
export const getInvoiceStats = ((...args: unknown[]) => call('getInvoiceStats', args)) as ServerData['getInvoiceStats'];
export const getTestimonials = ((...args: unknown[]) => call('getTestimonials', args)) as ServerData['getTestimonials'];
export const getApprovedTestimonials = ((...args: unknown[]) => call('getApprovedTestimonials', args)) as ServerData['getApprovedTestimonials'];
export const getPendingTestimonials = ((...args: unknown[]) => call('getPendingTestimonials', args)) as ServerData['getPendingTestimonials'];
export const updateTestimonial = ((...args: unknown[]) => call('updateTestimonial', args)) as ServerData['updateTestimonial'];
export const deleteTestimonial = ((...args: unknown[]) => call('deleteTestimonial', args)) as ServerData['deleteTestimonial'];
