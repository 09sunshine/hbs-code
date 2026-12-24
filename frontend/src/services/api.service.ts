import { apiRequest, invalidateApiCache } from "../api/client";

export const ApiService = {
  // Auth
  async signIn(email: string, password: string) {
    return apiRequest("/auth/sign-in/email", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  async signUp(payload: { name: string; email: string; password: string; role?: string; phone?: string; companyName?: string }) {
    return apiRequest("/auth/sign-up/email", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async verifyEmailOtp(payload: { email: string; otp: string }) {
    return apiRequest("/auth/verify-email-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async resendOtp(email: string, type: "verify" | "reset" = "verify") {
    return apiRequest("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ email, type }),
    });
  },

  async forgotPassword(email: string) {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(payload: { email: string; otp: string; newPassword: string }) {
    return apiRequest("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async signOut() {
    try {
      return await apiRequest("/auth/sign-out", { method: "POST" });
    } finally {
      invalidateApiCache();
    }
  },

  async getCurrentUser(forceRefresh = false) {
    return apiRequest("/auth/me", {
      cacheTtlMs: 30_000,
      skipCache: forceRefresh,
    });
  },

  // Multi-Role System & Governance
  async getRoleCatalog() {
    return apiRequest("/roles/catalog", { cacheTtlMs: 300_000 });
  },

  async getMyRoles(forceRefresh = false) {
    return apiRequest("/roles/me", {
      cacheTtlMs: 25_000,
      skipCache: forceRefresh,
    });
  },

  async applyForRole(data: { requestedRole: string; organization?: string; city?: string; applicationData?: Record<string, any> }) {
    const res = await apiRequest("/roles/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async withdrawRoleApplication(id: string) {
    const res = await apiRequest(`/roles/applications/${id}/withdraw`, {
      method: "PUT",
    });
    invalidateApiCache();
    return res;
  },

  async updateRoleProfile(roleName: string, data: { profileData: Record<string, any>; isPublic?: boolean }) {
    const res = await apiRequest(`/roles/profiles/${encodeURIComponent(roleName)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache("/roles/me");
    return res;
  },

  async switchActiveRole(role: string) {
    const res = await apiRequest("/roles/switch", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
    invalidateApiCache();
    return res;
  },

  // Events
  async getEvents(params: Record<string, string> = {}) {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/events${query ? `?${query}` : ""}`);
  },

  async getEventBySlug(slug: string) {
    return apiRequest(`/events/${slug}`);
  },

  async getBoothTypes(slug: string) {
    return apiRequest(`/events/${slug}/booth-types`);
  },

  // Exhibitors
  async getExhibitors(params: Record<string, string> = {}, forceRefresh = false) {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/exhibitors${query ? `?${query}` : ""}`, {
      cacheTtlMs: 10_000,
      skipCache: forceRefresh,
    });
  },

  async getExhibitorById(id: string) {
    return apiRequest(`/exhibitors/${id}`);
  },

  // Booth reservations
  async getAvailableBooths(eventSlug: string) {
    return apiRequest(`/booths/available?eventSlug=${encodeURIComponent(eventSlug)}`);
  },

  async reserveBooth(data: {
    eventSlug: string;
    boothNumber: string;
    companyName: string;
    paymentMethod: string;
    phoneNumber?: string;
  }) {
    return apiRequest("/booths/reserve", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getMyReservations() {
    return apiRequest("/booths/my-reservations");
  },

  // Tickets
  async purchaseTicket(data: {
    eventSlug: string;
    attendeeName: string;
    attendeeEmail: string;
    quantity: number;
    paymentMethod: string;
    phoneNumber?: string;
  }) {
    return apiRequest("/tickets/purchase", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getMyTickets() {
    return apiRequest("/tickets/my-tickets");
  },

  async getTicketQR(ticketId: string) {
    return apiRequest(`/tickets/${ticketId}/qr`);
  },

  // Check-In Staff
  async verifyTicket(token: string) {
    return apiRequest("/checkin/verify", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  async redeemTicket(token: string) {
    return apiRequest("/checkin/redeem", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  // Payments
  async getExchangeRate() {
    return apiRequest("/payments/exchange-rate");
  },

  async createPaymentIntent(data: {
    amount?: number;
    currency?: string;
    provider?: string;
    paymentMethod?: string;
    phoneNumber?: string;
    orderType?: string;
    projectId?: string;
    description?: string;
    retryReferenceId?: string;
    returnUrl?: string;
  }) {
    return apiRequest("/payments/create-intent", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async retryPayment(data: {
    referenceId: string;
    provider?: string;
    paymentMethod?: string;
    phoneNumber?: string;
    returnUrl?: string;
  }) {
    return apiRequest("/payments/retry", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async verifyPayment(referenceId: string, transactionId?: string, provider = "PAYM") {
    return apiRequest("/payments/verify", {
      method: "POST",
      body: JSON.stringify({ referenceId: referenceId || undefined, transactionId: transactionId || undefined, provider }),
    });
  },

  async getOrderStatus(referenceId: string) {
    return apiRequest(`/payments/status/${encodeURIComponent(referenceId)}`);
  },

  async getMyOrders() {
    return apiRequest("/payments/my-orders");
  },

  async getMyInvoices() {
    return apiRequest("/payments/my-invoices");
  },

  // Content & Interactivity
  async getInterviews() {
    return apiRequest("/content/interviews");
  },

  async getInterviewBySlug(slug: string) {
    return apiRequest(`/content/interviews/${slug}`);
  },

  async getSponsors() {
    return apiRequest("/content/sponsors");
  },

  async getGallery() {
    return apiRequest("/content/gallery");
  },

  async submitContact(data: { fullName: string; email: string; interest: string; message: string }) {
    return apiRequest("/content/contact", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async subscribeNewsletter(email: string) {
    return apiRequest("/content/newsletter", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async getNotifications() {
    return apiRequest("/content/notifications");
  },

  // Exhibitor Workspace
  async getExhibitorOverview() {
    return apiRequest("/exhibitors/me/overview");
  },

  async getExhibitorProfile() {
    return apiRequest("/exhibitors/me/profile");
  },

  async updateExhibitorProfile(data: any) {
    return apiRequest("/exhibitors/me/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async getExhibitorProducts() {
    return apiRequest("/exhibitors/me/products");
  },

  async addExhibitorProduct(data: any) {
    return apiRequest("/exhibitors/me/products", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Admin Workspace
  async getAdminOverview() {
    return apiRequest("/admin/analytics/overview");
  },

  async getAdminRevenue(period = "This year") {
    return apiRequest(`/admin/analytics/revenue?period=${encodeURIComponent(period)}`);
  },

  async createAdminEvent(data: any) {
    return apiRequest("/admin/events", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateAdminEvent(id: string, data: any) {
    return apiRequest(`/admin/events/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteAdminEvent(id: string) {
    return apiRequest(`/admin/events/${id}`, {
      method: "DELETE",
    });
  },

  async getAdminEventProgram(eventId: string) {
    return apiRequest(`/admin/events/${eventId}/program`);
  },

  async updateAdminEventVenue(
    eventId: string,
    data: { name: string; address: string; capacity?: number; contactPhone?: string },
  ) {
    return apiRequest(`/admin/events/${eventId}/venue`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async createAdminEventSchedule(
    eventId: string,
    data: { timeSlot: string; title: string; location: string; dayNumber: number; orderIndex?: number },
  ) {
    return apiRequest(`/admin/events/${eventId}/schedules`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateAdminEventSchedule(
    eventId: string,
    scheduleId: string,
    data: { timeSlot?: string; title?: string; location?: string; dayNumber?: number; orderIndex?: number },
  ) {
    return apiRequest(`/admin/events/${eventId}/schedules/${scheduleId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteAdminEventSchedule(eventId: string, scheduleId: string) {
    return apiRequest(`/admin/events/${eventId}/schedules/${scheduleId}`, {
      method: "DELETE",
    });
  },

  async getAdminExhibitors() {
    return apiRequest("/admin/exhibitors");
  },

  async approveExhibitor(id: string) {
    return apiRequest(`/admin/exhibitors/${id}/approve`, { method: "PUT" });
  },

  async rejectExhibitor(id: string) {
    return apiRequest(`/admin/exhibitors/${id}/reject`, { method: "PUT" });
  },

  async updateAdminExhibitor(id: string, data: any) {
    const res = await apiRequest(`/admin/exhibitors/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminExhibitor(id: string) {
    const res = await apiRequest(`/admin/exhibitors/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminEvents() {
    return apiRequest("/admin/events");
  },

  async getAdminVisitors() {
    return apiRequest("/admin/visitors");
  },

  async getAdminTickets() {
    return apiRequest("/admin/tickets");
  },

  async getAdminPayments() {
    return apiRequest("/admin/payments");
  },

  // Supabase Object Storage Upload
  async uploadEventThumbnail(payload: { base64Data: string; fileName: string; mimeType: string }) {
    return apiRequest("/uploads/event-thumbnail", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Media Uploads
  async uploadApplicationMedia(payload: {
    purpose: "speaker-headshot" | "partner-logo" | "sponsor-logo" | "exhibitor-logo" | "volunteer-photo" | "project-image" | "staff-photo";
    base64Data: string;
    fileName: string;
    mimeType: string;
  }) {
    return apiRequest("/uploads/application-media", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async uploadImage(payload: {
    folder?: string;
    base64Data: string;
    fileName: string;
    mimeType: string;
  }) {
    return apiRequest("/uploads/image", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Speaker Applications & Directory
  async applySpeaker(data: any) {
    return apiRequest("/speakers/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getApprovedSpeakers(forceRefresh = false) {
    return apiRequest("/speakers", { cacheTtlMs: 10_000, skipCache: forceRefresh });
  },

  // Partner Applications & Directory
  async applyPartner(data: any) {
    return apiRequest("/partners/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getApprovedPartners(forceRefresh = false) {
    return apiRequest("/partners", { cacheTtlMs: 10_000, skipCache: forceRefresh });
  },

  // Sponsorship Packages & Applications
  async getSponsorshipPackages() {
    return apiRequest("/sponsors/packages");
  },

  async getApprovedSponsors(forceRefresh = false) {
    return apiRequest("/sponsors", { cacheTtlMs: 10_000, skipCache: forceRefresh });
  },

  async applySponsor(data: any) {
    return apiRequest("/sponsors/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Volunteer Management (New Feature)
  async applyVolunteer(data: any) {
    return apiRequest("/volunteers/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getMyVolunteerStatus() {
    return apiRequest("/volunteers/me");
  },

  // Pitch Your Business & Project Submissions
  async getPitchFee(forceRefresh = false) {
    return apiRequest("/projects/fee", { cacheTtlMs: 5_000, skipCache: forceRefresh });
  },

  async submitProject(data: any) {
    const res = await apiRequest("/projects/submit", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async getMyProjects() {
    return apiRequest("/projects/me");
  },

  async getApprovedProjectsForInvestors() {
    return apiRequest("/investors/projects");
  },

  async updateInvestorProfile(data: any) {
    return apiRequest("/investors/profile", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Community & Youth
  async submitCommunity(data: any) {
    return apiRequest("/community/submit", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async applyYouth(data: any) {
    return apiRequest("/youth/apply", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // VIP Experiences, After-Parties & B2B
  async getExperiences() {
    return apiRequest("/experiences");
  },

  async bookExperience(data: any) {
    return apiRequest("/experiences/book", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getMyBookings() {
    return apiRequest("/experiences/my-bookings");
  },

  async requestB2BMeeting(data: any) {
    return apiRequest("/experiences/b2b/request", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getMyB2BMeetings() {
    return apiRequest("/experiences/b2b/my-meetings");
  },

  // Admin Extended Applications Lifecycle Management
  async getAdminSpeakers() {
    return apiRequest("/admin/speakers");
  },

  async updateAdminSpeaker(id: string, data: any) {
    return apiRequest(`/admin/speakers/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async editAdminSpeaker(id: string, data: any) {
    const res = await apiRequest(`/admin/speakers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminSpeaker(id: string) {
    const res = await apiRequest(`/admin/speakers/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminPartners() {
    return apiRequest("/admin/partners");
  },

  async updateAdminPartner(id: string, data: any) {
    return apiRequest(`/admin/partners/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async editAdminPartner(id: string, data: any) {
    const res = await apiRequest(`/admin/partners/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminPartner(id: string) {
    const res = await apiRequest(`/admin/partners/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminSponsors() {
    return apiRequest("/admin/sponsors");
  },

  async updateAdminSponsor(id: string, data: any) {
    return apiRequest(`/admin/sponsors/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async editAdminSponsor(id: string, data: any) {
    const res = await apiRequest(`/admin/sponsors/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminSponsor(id: string) {
    const res = await apiRequest(`/admin/sponsors/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminVolunteers() {
    return apiRequest("/admin/volunteers");
  },

  async updateAdminVolunteer(id: string, data: any) {
    return apiRequest(`/admin/volunteers/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async editAdminVolunteer(id: string, data: any) {
    const res = await apiRequest(`/admin/volunteers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminVolunteer(id: string) {
    const res = await apiRequest(`/admin/volunteers/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminProjects() {
    return apiRequest("/admin/projects");
  },

  async updateAdminProject(id: string, data: any) {
    return apiRequest(`/admin/projects/${id}/score`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async editAdminProject(id: string, data: any) {
    const res = await apiRequest(`/admin/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminProject(id: string) {
    const res = await apiRequest(`/admin/projects/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  // Public Confirmed Volunteers, Pitching Projects & Staff Directories
  async getPublicVolunteers(forceRefresh = false) {
    return apiRequest("/applications/volunteers", forceRefresh ? { cache: "no-store" } : {});
  },

  async getPublicProjects(forceRefresh = false) {
    return apiRequest("/applications/projects", forceRefresh ? { cache: "no-store" } : {});
  },

  async getPublicProjectById(id: string) {
    return apiRequest(`/applications/projects/${id}`);
  },

  async getPublicStaff(forceRefresh = false) {
    return apiRequest("/applications/staff", forceRefresh ? { cache: "no-store" } : {});
  },

  // Admin Staff Management
  async getAdminStaff() {
    return apiRequest("/admin/staff");
  },

  async createAdminStaff(data: any) {
    const res = await apiRequest("/admin/staff", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async updateAdminStaff(id: string, data: any) {
    const res = await apiRequest(`/admin/staff/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminStaff(id: string) {
    const res = await apiRequest(`/admin/staff/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async getAdminPitchFee() {
    return apiRequest("/admin/settings/pitch-fee", { skipCache: true });
  },

  async updateAdminPitchFee(feeUsd: number) {
    const res = await apiRequest("/admin/settings/pitch-fee", {
      method: "PUT",
      body: JSON.stringify({ feeUsd }),
    });
    invalidateApiCache();
    return res;
  },

  async getAdminAuditLogs() {
    return apiRequest("/admin/audit-logs");
  },

  // Admin Multi-Role Applications & User Governance
  async getAdminRoleApplications(params: { status?: string; role?: string } = {}) {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return apiRequest(`/admin/role-applications${query ? `?${query}` : ""}`);
  },

  async decideAdminRoleApplication(id: string, decision: "approved" | "rejected" | "under_review", reviewNotes?: string) {
    const res = await apiRequest(`/admin/role-applications/${id}/decision`, {
      method: "PUT",
      body: JSON.stringify({ decision, reviewNotes }),
    });
    invalidateApiCache();
    return res;
  },

  async updateAdminRoleApplication(id: string, data: any) {
    const res = await apiRequest(`/admin/role-applications/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminRoleApplication(id: string) {
    const res = await apiRequest(`/admin/role-applications/${id}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  // Admin Manual Member Creation
  async createAdminSpeaker(data: any) {
    const res = await apiRequest("/admin/speakers", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminPartner(data: any) {
    const res = await apiRequest("/admin/partners", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminExhibitor(data: any) {
    const res = await apiRequest("/admin/exhibitors", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminSponsor(data: any) {
    const res = await apiRequest("/admin/sponsors", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminVolunteer(data: any) {
    const res = await apiRequest("/admin/volunteers", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminProject(data: any) {
    const res = await apiRequest("/admin/projects", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async createAdminUser(data: any) {
    const res = await apiRequest("/admin/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async getAdminUsers() {
    return apiRequest("/admin/users");
  },

  async updateAdminUser(userId: string, data: any) {
    const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    invalidateApiCache();
    return res;
  },

  async deleteAdminUser(userId: string) {
    const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    });
    invalidateApiCache();
    return res;
  },

  async grantAdminUserRole(userId: string, role: string, reason?: string) {
    const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}/roles/grant`, {
      method: "POST",
      body: JSON.stringify({ role, reason }),
    });
    invalidateApiCache();
    return res;
  },

  async revokeAdminUserRole(userId: string, role: string, reason?: string) {
    const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}/roles/revoke`, {
      method: "POST",
      body: JSON.stringify({ role, reason }),
    });
    invalidateApiCache();
    return res;
  },

  async updateAdminUserStatus(userId: string, status: "active" | "suspended", reason?: string) {
    const res = await apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, reason }),
    });
    invalidateApiCache();
    return res;
  },

  async getAdminRoleAuditLogs() {
    return apiRequest("/admin/role-audit-logs");
  },
};

