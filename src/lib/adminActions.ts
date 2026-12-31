'use server';
/**
 * The one door between the admin screens and the database. Every admin read and
 * write runs here, on the server, after the caller proves they are an admin with
 * a fresh Firebase ID token. The browser never talks to Firestore directly.
 */
import * as data from './server/adminData';
import { toPlain } from './server/toPlain';
import { verifyAdminToken } from './serverAdminAuth';

/* eslint-disable @typescript-eslint/no-explicit-any */
const ACTIONS: Record<string, (...args: any[]) => Promise<unknown>> = {
  getProducts: data.getProducts,
  getFeaturedProducts: data.getFeaturedProducts,
  getProductsByVisibility: data.getProductsByVisibility,
  getProductsByCategory: data.getProductsByCategory,
  getAllProductCategories: data.getAllProductCategories,
  getProductBySlug: data.getProductBySlug,
  getProductById: data.getProductById,
  getAllProductsAdmin: data.getAllProductsAdmin,
  createProduct: data.createProduct,
  updateProduct: data.updateProduct,
  deleteProduct: data.deleteProduct,
  getProjects: data.getProjects,
  getProjectById: data.getProjectById,
  createProject: data.createProject,
  updateProject: data.updateProject,
  deleteProject: data.deleteProject,
  getActivePromotions: data.getActivePromotions,
  getAllPromotions: data.getAllPromotions,
  createPromotion: data.createPromotion,
  updatePromotion: data.updatePromotion,
  getBlogPosts: data.getBlogPosts,
  getFeaturedBlogPosts: data.getFeaturedBlogPosts,
  getBlogPostBySlug: data.getBlogPostBySlug,
  getAllBlogPostsAdmin: data.getAllBlogPostsAdmin,
  createBlogPost: data.createBlogPost,
  updateBlogPost: data.updateBlogPost,
  deleteBlogPost: data.deleteBlogPost,
  getNextJobNumber: data.getNextJobNumber,
  getJobs: data.getJobs,
  getJob: data.getJob,
  createJob: data.createJob,
  updateJob: data.updateJob,
  deleteJob: data.deleteJob,
  getJobStats: data.getJobStats,
  getNextInvoiceNumber: data.getNextInvoiceNumber,
  generateInvoice: data.generateInvoice,
  getBlogViewStats: data.getBlogViewStats,
  getWebVitalsSummary: data.getWebVitalsSummary,
  getProductAnalytics: data.getProductAnalytics,
  getProductEventTrend: data.getProductEventTrend,
  getRevenueByMonth: data.getRevenueByMonth,
  getClients: data.getClients,
  getClient: data.getClient,
  createClient: data.createClient,
  updateClient: data.updateClient,
  deleteClient: data.deleteClient,
  getJobsByClientId: data.getJobsByClientId,
  getClientStats: data.getClientStats,
  getLeads: data.getLeads,
  getLeadById: data.getLeadById,
  getLeadByPhone: data.getLeadByPhone,
  createLead: data.createLead,
  updateLead: data.updateLead,
  deleteLead: data.deleteLead,
  getLeadConversionStats: data.getLeadConversionStats,
  getInvoicesForJob: data.getInvoicesForJob,
  getInvoiceSourceJobs: data.getInvoiceSourceJobs,
  createInvoiceFromJob: data.createInvoiceFromJob,
  recordInvoicePayment: data.recordInvoicePayment,
  cancelInvoice: data.cancelInvoice,
  getInvoices: data.getInvoices,
  getInvoicesForJobs: data.getInvoicesForJobs,
  getInvoiceById: data.getInvoiceById,
  createInvoice: data.createInvoice,
  updateInvoice: data.updateInvoice,
  saveInvoiceDetails: data.saveInvoiceDetails,
  deleteInvoice: data.deleteInvoice,
  getInvoiceStats: data.getInvoiceStats,
  getTestimonials: data.getTestimonials,
  getApprovedTestimonials: data.getApprovedTestimonials,
  getPendingTestimonials: data.getPendingTestimonials,
  updateTestimonial: data.updateTestimonial,
  deleteTestimonial: data.deleteTestimonial,
};
/* eslint-enable @typescript-eslint/no-explicit-any */

export type AdminDataResult = { ok: true; value: unknown } | { ok: false; error: string };

/** Runs one named admin data function for a verified admin. */
export async function runAdminData(token: string, action: string, args: unknown[]): Promise<AdminDataResult> {
  const check = await verifyAdminToken(token);
  if (!check.ok) return { ok: false, error: check.error ?? 'Admin access required' };
  if (typeof action !== 'string' || !Object.hasOwn(ACTIONS, action)) return { ok: false, error: 'Unknown admin action' };
  if (!Array.isArray(args)) return { ok: false, error: 'Invalid arguments' };
  try {
    const value = await ACTIONS[action](...args);
    return { ok: true, value: toPlain(value) };
  } catch (err) {
    console.error(`Admin action ${action} failed:`, err);
    return { ok: false, error: err instanceof Error ? err.message : 'Something went wrong' };
  }
}

/** Tells the admin screen whether the signed-in user is an admin. */
export async function checkAdminAccess(token: string): Promise<boolean> {
  return (await verifyAdminToken(token)).ok;
}
