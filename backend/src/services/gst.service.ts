import { supabase } from "../utils/supabase";
import { AppError, Errors } from "../utils/response";
import { GSTReturn, Quarter } from "../types";

export class GSTService {
 private userId: string;

 constructor(userId: string) {
 this.userId = userId;
 }

 /**
 * Generate GSTR-1 (outward supplies) for a quarter
 */
 async generateGSTR1(
 businessId: string,
 quarter: Quarter,
 financialYear: string
 ): Promise<GSTReturn> {
 const quarterDates = this.getQuarterDates(quarter, financialYear);

 // Upsert or create GST return
 const { data: existing } = await supabase
 .from("gst_returns")
 .select("*")
 .eq("business_id", businessId)
 .eq("user_id", this.userId)
 .eq("financial_year", financialYear)
 .eq("quarter", quarter)
 .single();

 // Calculate outward supplies (invoices)
 const { data: invoices, error: invError } = await supabase
 .from("invoices")
 .select("*")
 .eq("business_id", businessId)
 .eq("user_id", this.userId)
 .gte("invoice_date", quarterDates.start)
 .lte("invoice_date", quarterDates.end)
 .neq("status", "draft")
 .neq("status", "cancelled")
 .neq("status", "void");

 if (invError) {
 throw new Error(`Failed to fetch invoices: ${invError.message}`);
 }

 const totalTaxableValue = (invoices || []).reduce(
 (sum, inv) => sum + (inv.sub_total || 0),
 0
 );
 const totalCGST = (invoices || []).reduce(
 (sum, inv) => sum + (inv.cgst_amount || 0),
 0
 );
 const totalSGST = (invoices || []).reduce(
 (sum, inv) => sum + (inv.sgst_amount || 0),
 0
 );
 const totalIGST = (invoices || []).reduce(
 (sum, inv) => sum + (inv.igst_amount || 0),
 0
 );
 const totalCess = (invoices || []).reduce(
 (sum, inv) => sum + (inv.cess_amount || 0),
 0
 );
 const b2bInvoiceCount = (invoices || []).length;

 // HSN summary
 const hsnSummary = this.buildHSNSummary(invoices || []);

 const gstData = {
 total_taxable_value: totalTaxableValue,
 total_cgst: totalCGST,
 total_sgst: totalSGST,
 total_igst: totalIGST,
 total_cess: totalCess,
 b2b_invoice_count: b2bInvoiceCount,
 hsn_summary: hsnSummary,
 filing_status: "draft" as const,
 quarter_start_date: quarterDates.start,
 quarter_end_date: quarterDates.end,
 };

 if (existing) {
 const { data, error } = await supabase
 .from("gst_returns")
 .update(gstData)
 .eq("id", existing.id)
 .eq("user_id", this.userId)
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to update GSTR-1: ${error.message}`);
 }
 return data;
 }

 const { data, error } = await supabase
 .from("gst_returns")
 .insert({
 user_id: this.userId,
 business_id: businessId,
 financial_year: financialYear,
 quarter,
 ...quarterDates,
 ...gstData,
 created_at: new Date().toISOString(),
 })
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to generate GSTR-1: ${error.message}`);
 }

 return data;
 }

 /**
 * Generate GSTR-3B (monthly summary) for a quarter
 */
 async generateGSTR3B(
 businessId: string,
 quarter: Quarter,
 financialYear: string
 ): Promise<GSTReturn> {
 // First ensure GSTR-1 is computed
 const gstr1 = await this.generateGSTR1(businessId, quarter, financialYear);

 // Calculate inward supplies (expenses with GST)
 const quarterDates = this.getQuarterDates(quarter, financialYear);
 const { data: expenses } = await supabase
 .from("expenses")
 .select("*")
 .eq("business_id", businessId)
 .eq("user_id", this.userId)
 .gte("expense_date", quarterDates.start)
 .lte("expense_date", quarterDates.end)
 .eq("gst_applicable", true);

 const inputCGST = (expenses || []).reduce((sum, e) => sum + (e.cgst_amount || 0), 0);
 const inputSGST = (expenses || []).reduce((sum, e) => sum + (e.sgst_amount || 0), 0);
 const inputIGST = (expenses || []).reduce((sum, e) => sum + (e.igst_amount || 0), 0);
 const inputCess = (expenses || []).reduce(
 (sum, e) => sum + (e.igst_amount || 0) * 0,
 0
 );

 const { data, error } = await supabase
 .from("gst_returns")
 .update({
 input_cgst: inputCGST,
 input_sgst: inputSGST,
 input_igst: inputIGST,
 input_cess: inputCess,
 })
 .eq("id", gstr1.id)
 .eq("user_id", this.userId)
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to generate GSTR-3B: ${error.message}`);
 }

 return data;
 }

 /**
 * List GST returns
 */
 async listGSTReturns(filters: {
 business_id?: string;
 quarter?: string;
 financial_year?: string;
 }): Promise<GSTReturn[]> {
 let query = supabase
 .from("gst_returns")
 .select("*")
 .eq("user_id", this.userId);

 if (filters.business_id) query = query.eq("business_id", filters.business_id);
 if (filters.quarter) query = query.eq("quarter", filters.quarter);
 if (filters.financial_year) query = query.eq("financial_year", filters.financial_year);

 const { data, error } = await query.order("created_at", { ascending: false });

 if (error) {
 throw new Error(`Failed to list GST returns: ${error.message}`);
 }

 return data || [];
 }

 /**
 * Get GST return by ID
 */
 async getGSTReturn(returnId: string): Promise<GSTReturn> {
 const { data, error } = await supabase
 .from("gst_returns")
 .select("*")
 .eq("id", returnId)
 .eq("user_id", this.userId)
 .single();

 if (error || !data) {
 throw Errors.notFound("GST return not found");
 }

 return data;
 }

 /**
 * File GST return (mark as filed)
 */
 async fileGSTReturn(
 returnId: string,
 acknowledgementNumber: string,
 filedAt?: string
 ): Promise<GSTReturn> {
 const { data, error } = await supabase
 .from("gst_returns")
 .update({
 filing_status: "filed",
 filed_at: filedAt || new Date().toISOString(),
 acknowledgment_number: acknowledgementNumber,
 })
 .eq("id", returnId)
 .eq("user_id", this.userId)
 .select()
 .single();

 if (error || !data) {
 throw new Error("Failed to file GST return");
 }

 return data;
 }

 /**
 * Get GST reconciliation data
 */
 async getReconciliation(
 businessId: string,
 quarter: Quarter,
 financialYear: string
 ): Promise<{
 outward: Record<string, unknown>;
 inward: Record<string, unknown>;
 mismatches: Array<{ type: string; description: string; amount: number }>;
 }> {
 const gstReturn = await this.getGSTReturnByPeriod(businessId, quarter, financialYear);

 // Fetch inward supplies
 const quarterDates = this.getQuarterDates(quarter, financialYear);
 const { data: expenses } = await supabase
 .from("expenses")
 .select("*")
 .eq("business_id", businessId)
 .eq("user_id", this.userId)
 .gte("expense_date", quarterDates.start)
 .lte("expense_date", quarterDates.end)
 .eq("gst_applicable", true);

 const inputCGST = (expenses || []).reduce((sum, e) => sum + (e.cgst_amount || 0), 0);
 const inputSGST = (expenses || []).reduce((sum, e) => sum + (e.sgst_amount || 0), 0);
 const inputIGST = (expenses || []).reduce((sum, e) => sum + (e.igst_amount || 0), 0);

 const outward = {
 total_taxable_value: gstReturn.total_taxable_value,
 total_cgst: gstReturn.total_cgst,
 total_sgst: gstReturn.total_sgst,
 total_igst: gstReturn.total_igst,
 };

 const inward = {
 input_cgst: inputCGST,
 input_sgst: inputSGST,
 input_igst: inputIGST,
 };

 const mismatches: Array<{ type: string; description: string; amount: number }> = [];
 const netCGST = gstReturn.total_cgst - inputCGST;
 const netSGST = gstReturn.total_sgst - inputSGST;
 const netIGST = gstReturn.total_igst - inputIGST;

 if (Math.abs(netCGST) > 1000) {
 mismatches.push({
 type: "CGST",
 description: `Net CGST liability is ${netCGST}. Verify input tax credit.`,
 amount: Math.abs(netCGST),
 });
 }
 if (Math.abs(netSGST) > 1000) {
 mismatches.push({
 type: "SGST",
 description: `Net SGST liability is ${netSGST}. Verify input tax credit.`,
 amount: Math.abs(netSGST),
 });
 }
 if (Math.abs(netIGST) > 1000) {
 mismatches.push({
 type: "IGST",
 description: `Net IGST liability is ${netIGST}. Verify input tax credit.`,
 amount: Math.abs(netIGST),
 });
 }

 return { outward, inward, mismatches };
 }

 /**
 * Get GST return by period (helper)
 */
 private async getGSTReturnByPeriod(
 businessId: string,
 quarter: Quarter,
 financialYear: string
 ): Promise<GSTReturn> {
 const { data, error } = await supabase
 .from("gst_returns")
 .select("*")
 .eq("business_id", businessId)
 .eq("user_id", this.userId)
 .eq("financial_year", financialYear)
 .eq("quarter", quarter)
 .single();

 if (error || !data) {
 throw Errors.notFound("GST return not found for this period");
 }

 return data;
 }

 /**
 * Get quarter date range
 */
 private getQuarterDates(quarter: Quarter, financialYear: string): { start: string; end: string } {
 const startYear = parseInt(financialYear.split("-")[0], 10);
 const quarterMonths: Record<Quarter, [number, number]> = {
 Q1: [4, 6], // Apr-Jun
 Q2: [7, 9], // Jul-Sep
 Q3: [10, 12], // Oct-Dec
 Q4: [1, 3], // Jan-Mar (next year)
 };

 const [startMonth, endMonth] = quarterMonths[quarter];
 const startYearAdj = quarter === "Q4" ? startYear + 1 : startYear;
 const endYearAdj = quarter === "Q4" ? startYear + 1 : startYear;

 return {
 start: `${startYearAdj}-${String(startMonth).padStart(2, "0")}-01`,
 end: `${endYearAdj}-${String(endMonth).padStart(2, "0")}-${new Date(endYearAdj, endMonth, 0).getDate()}`,
 };
 }

 /**
 * Build HSN-wise summary
 */
 private buildHSNSummary(invoices: Record<string, unknown>[]): unknown[] {
 const hsnMap: Record<string, { description: string; taxable_value: number; gst_rate: number; gst_amount: number }> = {};

 for (const inv of invoices) {
 const items = (inv.line_items as Array<Record<string, unknown>>) || [];
 for (const item of items) {
 const hsn = (item.hsn_code as string) || "UNCLASSIFIED";
 if (!hsnMap[hsn]) {
 hsnMap[hsn] = { description: item.description as string, taxable_value: 0, gst_rate: item.gst_rate as number, gst_amount: 0 };
 }
 hsnMap[hsn].taxable_value += (item.amount as number) || 0;
 hsnMap[hsn].gst_amount += ((item.cgst as number) || 0) + ((item.sgst as number) || 0) + ((item.igst as number) || 0);
 }
 }

 return Object.entries(hsnMap).map(([hsn, data]) => ({
 hsn_code: hsn,
 ...data,
 }));
 }
}
