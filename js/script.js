 /**
         * BILLZEN Invoice Management System
         * Full Production-Ready Implementation
         */

        (function() {
            'use strict';

            // --- Configuration ---
            const CONFIG = {
                MOCK_API_DELAY: 800,
                INVOICE_PREFIX: 'INV-',
                ITEMS_PER_PAGE: 10
            };

            // --- Application State ---
            let state = {
                invoices: [],
                filteredInvoices: [],
                isLoading: true,
                error: null,
                currentPage: 1,
                filters: {
                    search: '',
                    status: 'all'
                },
                selectedInvoice: null,
                deleteTarget: null
            };

            // --- DOM Elements ---
            const elements = {
                tableBody: document.getElementById('invoice-table-body'),
                searchInput: document.getElementById('invoice-search'),
                statusFilter: document.getElementById('status-filter'),
                feedbackContainer: document.getElementById('status-feedback'),
                metricsContainer: document.getElementById('metrics-container'),
                showingCount: document.getElementById('showing-count'),
                totalCount: document.getElementById('total-count'),
                exportBtn: document.getElementById('export-btn'),
                newInvoiceBtn: document.getElementById('new-invoice-btn'),
                prevPage: document.getElementById('prev-page'),
                nextPage: document.getElementById('next-page'),
                pageInfo: document.getElementById('page-info'),
                // Modals
                invoiceModal: document.getElementById('invoice-modal'),
                invoiceForm: document.getElementById('invoice-form'),
                viewModal: document.getElementById('view-modal'),
                viewModalContent: document.getElementById('view-modal-content'),
                editModal: document.getElementById('edit-modal'),
                editForm: document.getElementById('edit-form'),
                deleteModal: document.getElementById('delete-modal'),
                deleteInvoiceId: document.getElementById('delete-invoice-id'),
                printContent: document.getElementById('print-content'),
                toastContainer: document.getElementById('toast-container')
            };

            // --- Utility Functions ---
            const formatCurrency = (amount) => `$${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
            
            const formatDate = (dateStr) => {
                const date = new Date(dateStr);
                return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
            };

            const showToast = (message, type = 'success') => {
                const colors = {
                    success: 'bg-green-600',
                    error: 'bg-red-600',
                    info: 'bg-blue-600'
                };
                const toast = document.createElement('div');
                toast.className = `toast ${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2`;
                toast.innerHTML = `
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        ${type === 'success' ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>' : 
                          type === 'error' ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>' :
                          '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>'}
                    </svg>
                    <span>${message}</span>
                `;
                elements.toastContainer.appendChild(toast);
                setTimeout(() => toast.remove(), 3000);
            };

            // --- Mock Data Generator ---
            const generateMockData = async () => {
                try {
                    const response = await fetch('https://jsonplaceholder.typicode.com/users');
                    if (!response.ok) throw new Error('Failed to fetch data');
                    const users = await response.json();

                    const descriptions = [
                        'Web Development Services', 'UI/UX Design Package', 'Monthly Maintenance',
                        'Consulting Services', 'Software License', 'Cloud Hosting',
                        'Marketing Campaign', 'SEO Optimization', 'API Integration', 'Mobile App Development'
                    ];

                    // Generate 25 records to demonstrate pagination effectively
                    const expandedData = [];
                    for (let i = 0; i < 25; i++) {
                        const user = users[i % users.length];
                        const amount = (Math.random() * 5000 + 500).toFixed(2);
                        const status = ['paid', 'pending', 'overdue'][Math.floor(Math.random() * 3)];
                        const date = new Date();
                        date.setDate(date.getDate() - Math.floor(Math.random() * 60));
                        
                        const dueDate = new Date(date);
                        dueDate.setDate(dueDate.getDate() + 15);

                        expandedData.push({
                            id: `${CONFIG.INVOICE_PREFIX}${202400 + i}`,
                            client: user.name + (i > 9 ? ` (${i + 1})` : ''),
                            email: user.email.toLowerCase(),
                            company: user.company.name,
                            address: `${user.address.street}, ${user.address.city}`,
                            phone: user.phone,
                            date: date.toISOString().split('T')[0],
                            dueDate: dueDate.toISOString().split('T')[0],
                            amount: parseFloat(amount),
                            status: status,
                            description: descriptions[i % descriptions.length] || 'Professional Services'
                        });
                    }
                    return expandedData;
                } catch (err) {
                    throw err;
                }
            };

            // --- Render Functions ---
            const renderMetrics = () => {
                const total = state.invoices.length;
                const paid = state.invoices.filter(i => i.status === 'paid').length;
                const pending = state.invoices.filter(i => i.status === 'pending').length;
                const overdue = state.invoices.filter(i => i.status === 'overdue').length;
                
                const totalAmount = state.invoices.reduce((sum, i) => sum + i.amount, 0);
                const paidAmount = state.invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
                const pendingAmount = state.invoices.filter(i => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0);
                const overdueAmount = state.invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + i.amount, 0);

                const metrics = [
                    { label: 'Total Invoices', count: total, amount: totalAmount, icon: '📄', bgColor: 'bg-slate-50', textColor: 'text-slate-600' },
                    { label: 'Paid', count: paid, amount: paidAmount, icon: '✓', bgColor: 'bg-green-50', textColor: 'text-green-600' },
                    { label: 'Pending', count: pending, amount: pendingAmount, icon: '⏳', bgColor: 'bg-amber-50', textColor: 'text-amber-600' },
                    { label: 'Overdue', count: overdue, amount: overdueAmount, icon: '⚠', bgColor: 'bg-red-50', textColor: 'text-red-600' }
                ];

                elements.metricsContainer.innerHTML = metrics.map(m => `
                    <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onclick="window.BillZen.filterByStatus('${m.label.toLowerCase()}')">
                        <div class="flex items-center justify-between mb-3">
                            <span class="text-sm font-medium text-slate-500">${m.label}</span>
                            <span class="text-sm font-bold ${m.textColor} ${m.bgColor} w-8 h-8 flex items-center justify-center rounded-lg">${m.icon}</span>
                        </div>
                        <div class="text-2xl font-bold text-slate-900 mb-1">${m.count}</div>
                        <div class="text-sm text-slate-500">${formatCurrency(m.amount)}</div>
                    </div>
                `).join('');
            };

            const renderTable = (data) => {
                if (data.length === 0) {
                    elements.tableBody.innerHTML = '';
                    showFeedback('no-results');
                    updatePagination(0);
                    return;
                }

                hideFeedback();
                
                // Pagination
                const startIndex = (state.currentPage - 1) * CONFIG.ITEMS_PER_PAGE;
                const endIndex = startIndex + CONFIG.ITEMS_PER_PAGE;
                const paginatedData = data.slice(startIndex, endIndex);

                elements.tableBody.innerHTML = paginatedData.map((inv, idx) => `
                    <tr class="hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}" data-id="${inv.id}">
                        <td class="px-6 py-4 font-medium text-blue-600">${inv.id}</td>
                        <td class="px-6 py-4">
                            <div class="font-medium text-slate-900">${inv.client}</div>
                            <div class="text-xs text-slate-400">${inv.email}</div>
                        </td>
                        <td class="px-6 py-4 text-sm text-slate-600">${formatDate(inv.date)}</td>
                        <td class="px-6 py-4 text-sm text-slate-600">${formatDate(inv.dueDate)}</td>
                        <td class="px-6 py-4 text-sm font-semibold text-slate-900">${formatCurrency(inv.amount)}</td>
                        <td class="px-6 py-4">
                            <span class="px-2.5 py-1 rounded-full text-xs font-semibold capitalize status-${inv.status}">
                                ${inv.status}
                            </span>
                        </td>
                        <td class="px-6 py-4 text-right">
                            <div class="flex justify-end gap-2">
                                <button onclick="window.BillZen.viewInvoice('${inv.id}')" class="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="View Details">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                                </button>
                                <button onclick="window.BillZen.editInvoice('${inv.id}')" class="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all" title="Edit">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                                </button>
                                <button onclick="window.BillZen.deleteInvoice('${inv.id}')" class="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Delete">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                </button>
                                <button onclick="window.BillZen.markAsPaid('${inv.id}')" class="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all ${inv.status === 'paid' ? 'hidden' : ''}" title="Mark as Paid">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
                
                updatePagination(data.length);
            };

            const updatePagination = (totalFilteredItems) => {
                const totalPages = Math.ceil(totalFilteredItems / CONFIG.ITEMS_PER_PAGE);
                const startItem = totalFilteredItems === 0 ? 0 : (state.currentPage - 1) * CONFIG.ITEMS_PER_PAGE + 1;
                const endItem = Math.min(state.currentPage * CONFIG.ITEMS_PER_PAGE, totalFilteredItems);

                elements.showingCount.textContent = `${startItem}-${endItem}`;
                elements.totalCount.textContent = totalFilteredItems;
                elements.pageInfo.textContent = `Page ${state.currentPage} of ${totalPages || 1}`;
                
                elements.prevPage.disabled = state.currentPage <= 1;
                elements.nextPage.disabled = state.currentPage >= totalPages || totalPages === 0;
            };

            const showFeedback = (type) => {
                elements.feedbackContainer.classList.remove('hidden');
                const title = document.getElementById('feedback-title');
                const message = document.getElementById('feedback-message');
                const icon = document.getElementById('feedback-icon');

                if (type === 'no-results') {
                    title.textContent = "No invoices found";
                    message.textContent = "Try adjusting your search or filters to find what you're looking for.";
                    icon.innerHTML = '<svg class="w-12 h-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
                } else if (type === 'error') {
                    title.textContent = "Data connection error";
                    message.textContent = "We couldn't retrieve the invoices at this time. Please check your network.";
                    icon.innerHTML = '<svg class="w-12 h-12 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>';
                }
            };

            const hideFeedback = () => elements.feedbackContainer.classList.add('hidden');

            const applyFilters = () => {
                const { search, status } = state.filters;
                
                state.filteredInvoices = state.invoices.filter(inv => {
                    const matchesSearch = inv.client.toLowerCase().includes(search.toLowerCase()) || 
                                          inv.id.toLowerCase().includes(search.toLowerCase()) ||
                                          inv.email.toLowerCase().includes(search.toLowerCase());
                    const matchesStatus = status === 'all' || inv.status === status;
                    
                    return matchesSearch && matchesStatus;
                });

                state.currentPage = 1;
                renderTable(state.filteredInvoices);
            };

            // --- Modal Functions ---
            const toggleModal = (modal, show) => {
                modal.classList.toggle('hidden', !show);
            };

            const viewInvoice = (id) => {
                const invoice = state.invoices.find(inv => inv.id === id);
                if (!invoice) return;
                
                state.selectedInvoice = invoice;

                elements.viewModalContent.innerHTML = `
                    <div class="grid grid-cols-2 gap-6">
                        <!-- Header -->
                        <div class="col-span-2 flex justify-between items-start border-b pb-4">
                            <div>
                                <div class="flex items-center gap-2 mb-2">
                                    <div class="w-10 h-10 bg-blue-600 rounded flex items-center justify-center font-bold text-white">B</div>
                                    <span class="text-xl font-bold">BILLZEN</span>
                                </div>
                                <p class="text-sm text-slate-500">123 Business Street<br>New York, NY 10001</p>
                            </div>
                            <div class="text-right">
                                <h2 class="text-2xl font-bold text-slate-900">${invoice.id}</h2>
                                <span class="inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold capitalize status-${invoice.status}">${invoice.status}</span>
                            </div>
                        </div>

                        <!-- Client Info -->
                        <div>
                            <h4 class="text-xs font-semibold text-slate-400 uppercase mb-2">Bill To</h4>
                            <p class="font-semibold text-slate-900">${invoice.client}</p>
                            <p class="text-sm text-slate-500">${invoice.company || 'N/A'}</p>
                            <p class="text-sm text-slate-500">${invoice.email}</p>
                            <p class="text-sm text-slate-500">${invoice.phone || 'N/A'}</p>
                        </div>

                        <!-- Dates -->
                        <div class="text-right">
                            <div class="mb-3">
                                <h4 class="text-xs font-semibold text-slate-400 uppercase">Issue Date</h4>
                                <p class="text-slate-900">${formatDate(invoice.date)}</p>
                            </div>
                            <div>
                                <h4 class="text-xs font-semibold text-slate-400 uppercase">Due Date</h4>
                                <p class="text-slate-900 ${invoice.status === 'overdue' ? 'text-red-600 font-semibold' : ''}">${formatDate(invoice.dueDate)}</p>
                            </div>
                        </div>

                        <!-- Description -->
                        <div class="col-span-2 bg-slate-50 rounded-lg p-4">
                            <h4 class="text-xs font-semibold text-slate-400 uppercase mb-2">Description</h4>
                            <p class="text-slate-700">${invoice.description || 'No description provided'}</p>
                        </div>

                        <!-- Amount -->
                        <div class="col-span-2 flex justify-between items-center bg-blue-50 rounded-lg p-4">
                            <span class="text-lg font-semibold text-slate-700">Total Amount</span>
                            <span class="text-2xl font-bold text-blue-600">${formatCurrency(invoice.amount)}</span>
                        </div>
                    </div>
                `;

                toggleModal(elements.viewModal, true);
            };

            const editInvoice = (id) => {
                const invoice = state.invoices.find(inv => inv.id === id);
                if (!invoice) return;

                const form = elements.editForm;
                form.elements.editId.value = invoice.id;
                form.elements.editClient.value = invoice.client;
                form.elements.editEmail.value = invoice.email;
                form.elements.editAmount.value = invoice.amount;
                form.elements.editStatus.value = invoice.status;
                form.elements.editDate.value = invoice.date;
                form.elements.editDueDate.value = invoice.dueDate;
                form.elements.editDescription.value = invoice.description || '';

                toggleModal(elements.editModal, true);
            };

            const deleteInvoice = (id) => {
                state.deleteTarget = id;
                elements.deleteInvoiceId.textContent = id;
                toggleModal(elements.deleteModal, true);
            };

            const confirmDelete = () => {
                if (!state.deleteTarget) return;

                state.invoices = state.invoices.filter(inv => inv.id !== state.deleteTarget);
                applyFilters();
                renderMetrics();
                toggleModal(elements.deleteModal, false);
                showToast(`Invoice ${state.deleteTarget} deleted successfully`, 'success');
                state.deleteTarget = null;
            };

            const markAsPaid = (id) => {
                const invoice = state.invoices.find(inv => inv.id === id);
                if (!invoice || invoice.status === 'paid') return;

                invoice.status = 'paid';
                applyFilters();
                renderMetrics();
                showToast(`Invoice ${id} marked as paid`, 'success');
            };

            const filterByStatus = (status) => {
                if (status === 'total invoices') {
                    elements.statusFilter.value = 'all';
                    state.filters.status = 'all';
                } else {
                    elements.statusFilter.value = status;
                    state.filters.status = status;
                }
                applyFilters();
            };

            const printInvoice = () => {
                if (!state.selectedInvoice) return;
                const inv = state.selectedInvoice;

                elements.printContent.innerHTML = `
                    <div style="padding: 40px; font-family: 'Inter', sans-serif;">
                        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 20px;">
                            <div>
                                <h1 style="font-size: 24px; font-weight: bold; color: #0F172A;">BILLZEN</h1>
                                <p style="color: #6B7280; font-size: 14px;">123 Business Street<br>New York, NY 10001</p>
                            </div>
                            <div style="text-align: right;">
                                <h2 style="font-size: 28px; font-weight: bold; color: #111827;">${inv.id}</h2>
                                <p style="font-size: 14px; color: #6B7280;">Status: ${inv.status.toUpperCase()}</p>
                            </div>
                        </div>
                        
                        <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
                            <div>
                                <h4 style="font-size: 12px; color: #9CA3AF; text-transform: uppercase; margin-bottom: 8px;">Bill To</h4>
                                <p style="font-weight: 600; color: #111827;">${inv.client}</p>
                                <p style="color: #6B7280;">${inv.email}</p>
                            </div>
                            <div style="text-align: right;">
                                <p><strong>Issue Date:</strong> ${formatDate(inv.date)}</p>
                                <p><strong>Due Date:</strong> ${formatDate(inv.dueDate)}</p>
                            </div>
                        </div>

                        <div style="background: #F8FAFC; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                            <h4 style="font-size: 12px; color: #9CA3AF; text-transform: uppercase; margin-bottom: 8px;">Description</h4>
                            <p style="color: #374151;">${inv.description || 'Professional Services'}</p>
                        </div>

                        <div style="background: #EFF6FF; padding: 20px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-size: 18px; font-weight: 600; color: #374151;">Total Amount</span>
                            <span style="font-size: 28px; font-weight: bold; color: #2563EB;">${formatCurrency(inv.amount)}</span>
                        </div>

                        <div style="margin-top: 40px; text-align: center; color: #9CA3AF; font-size: 12px;">
                            <p>Thank you for your business!</p>
                            <p>Payment is due within 15 days of invoice date.</p>
                        </div>
                    </div>
                `;

                document.getElementById('print-area').classList.remove('hidden');
                window.print();
                document.getElementById('print-area').classList.add('hidden');
            };

            const downloadPDF = () => {
                if (!state.selectedInvoice) return;
                showToast('PDF download started...', 'info');
                
                // Simulate PDF generation
                setTimeout(() => {
                    const inv = state.selectedInvoice;
                    const content = `
BILLZEN INVOICE
================

Invoice: ${inv.id}
Status: ${inv.status.toUpperCase()}
Date: ${formatDate(inv.date)}
Due: ${formatDate(inv.dueDate)}

BILL TO:
${inv.client}
${inv.email}

DESCRIPTION:
${inv.description || 'Professional Services'}

TOTAL AMOUNT: ${formatCurrency(inv.amount)}

---
Thank you for your business!
                    `;
                    
                    const blob = new Blob([content], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${inv.id}_invoice.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast('Invoice downloaded successfully!', 'success');
                }, 1000);
            };

            // --- Export CSV ---
            const exportCSV = () => {
                if (state.filteredInvoices.length === 0) {
                    showToast('No data to export', 'error');
                    return;
                }

                const headers = ['Invoice ID', 'Client', 'Email', 'Company', 'Issue Date', 'Due Date', 'Amount', 'Status', 'Description'];
                const rows = state.filteredInvoices.map(inv => [
                    inv.id,
                    `"${inv.client}"`,
                    inv.email,
                    `"${inv.company || ''}"`,
                    inv.date,
                    inv.dueDate,
                    inv.amount,
                    inv.status,
                    `"${inv.description || ''}"`
                ]);

                let csvContent = "data:text/csv;charset=utf-8," 
                    + headers.join(",") + "\n"
                    + rows.map(e => e.join(",")).join("\n");

                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", `billzen_invoices_${new Date().toISOString().split('T')[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showToast('CSV exported successfully!', 'success');
            };

            // --- Initialization ---
            const init = async () => {
                try {
                    state.isLoading = true;
                    
                    const [data] = await Promise.all([
                        generateMockData(),
                        new Promise(resolve => setTimeout(resolve, CONFIG.MOCK_API_DELAY))
                    ]);

                    state.invoices = data;
                    state.filteredInvoices = data;
                    state.isLoading = false;

                    renderMetrics();
                    renderTable(state.filteredInvoices);

                    // Set default dates in new invoice form
                    const today = new Date().toISOString().split('T')[0];
                    const dueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    elements.invoiceForm.elements.date.value = today;
                    elements.invoiceForm.elements.dueDate.value = dueDate;

                } catch (error) {
                    console.error('App Init Error:', error);
                    state.isLoading = false;
                    showFeedback('error');
                }
            };

            // --- Event Listeners ---
            elements.searchInput.addEventListener('input', (e) => {
                state.filters.search = e.target.value;
                applyFilters();
            });

            elements.statusFilter.addEventListener('change', (e) => {
                state.filters.status = e.target.value;
                applyFilters();
            });

            elements.exportBtn.addEventListener('click', exportCSV);

            elements.newInvoiceBtn.addEventListener('click', () => {
                elements.invoiceForm.reset();
                const today = new Date().toISOString().split('T')[0];
                const dueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                elements.invoiceForm.elements.date.value = today;
                elements.invoiceForm.elements.dueDate.value = dueDate;
                toggleModal(elements.invoiceModal, true);
            });

            // Modal close buttons
            document.getElementById('close-modal').addEventListener('click', () => toggleModal(elements.invoiceModal, false));
            document.getElementById('cancel-modal').addEventListener('click', () => toggleModal(elements.invoiceModal, false));
            document.getElementById('close-view-modal').addEventListener('click', () => toggleModal(elements.viewModal, false));
            document.getElementById('close-edit-modal').addEventListener('click', () => toggleModal(elements.editModal, false));
            document.getElementById('cancel-edit-modal').addEventListener('click', () => toggleModal(elements.editModal, false));
            document.getElementById('cancel-delete').addEventListener('click', () => toggleModal(elements.deleteModal, false));
            document.getElementById('confirm-delete').addEventListener('click', confirmDelete);
            document.getElementById('print-invoice-btn').addEventListener('click', printInvoice);
            document.getElementById('download-pdf-btn').addEventListener('click', downloadPDF);

            // Pagination
            elements.prevPage.addEventListener('click', () => {
                if (state.currentPage > 1) {
                    state.currentPage--;
                    renderTable(state.filteredInvoices);
                }
            });

            elements.nextPage.addEventListener('click', () => {
                const totalPages = Math.ceil(state.filteredInvoices.length / CONFIG.ITEMS_PER_PAGE);
                if (state.currentPage < totalPages) {
                    state.currentPage++;
                    renderTable(state.filteredInvoices);
                }
            });

            // New Invoice Form
            elements.invoiceForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(elements.invoiceForm);
                
                const newInv = {
                    id: `${CONFIG.INVOICE_PREFIX}${202400 + state.invoices.length + 1}`,
                    client: formData.get('client'),
                    email: formData.get('email'),
                    company: '',
                    phone: '',
                    address: '',
                    date: formData.get('date'),
                    dueDate: formData.get('dueDate'),
                    amount: parseFloat(formData.get('amount')),
                    status: formData.get('status'),
                    description: formData.get('description')
                };

                state.invoices.unshift(newInv);
                applyFilters();
                renderMetrics();
                toggleModal(elements.invoiceModal, false);
                showToast(`Invoice ${newInv.id} created successfully!`, 'success');
            });

            // Edit Invoice Form
            elements.editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(elements.editForm);
                const id = formData.get('editId');
                
                const invoice = state.invoices.find(inv => inv.id === id);
                if (!invoice) return;

                invoice.client = formData.get('editClient');
                invoice.email = formData.get('editEmail');
                invoice.amount = parseFloat(formData.get('editAmount'));
                invoice.status = formData.get('editStatus');
                invoice.date = formData.get('editDate');
                invoice.dueDate = formData.get('editDueDate');
                invoice.description = formData.get('editDescription');

                applyFilters();
                renderMetrics();
                toggleModal(elements.editModal, false);
                showToast(`Invoice ${id} updated successfully!`, 'success');
            });

            // Close modals on backdrop click
            [elements.invoiceModal, elements.viewModal, elements.editModal, elements.deleteModal].forEach(modal => {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) toggleModal(modal, false);
                });
            });

            // Expose global functions
            window.BillZen = {
                viewInvoice,
                editInvoice,
                deleteInvoice,
                markAsPaid,
                filterByStatus
            };

            // Start Application
            init();

        })();