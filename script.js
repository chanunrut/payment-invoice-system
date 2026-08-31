// 1. URL ของ Web App
const API_URL = "https://script.google.com/macros/s/AKfycbwW-Yp8JIhg6MSFF18RBOCbmBzPaTvu0ynPfq5Tyc0B15n8tZlmanEO30drQ4R9OT9LFA/exec"; 

let globalCustomers = []; 

document.addEventListener("DOMContentLoaded", () => {
    fetchInitialData();
});

// ==========================================
// ระบบสลับหน้าจอ (Menu Navigation)
// ==========================================
const menuItems = document.querySelectorAll('.menu li');
const pagePayment = document.getElementById('pagePayment');
const pageNewInvoice = document.getElementById('pageNewInvoice');
const pageReport = document.getElementById('pageReport'); 

if(menuItems.length >= 3) {
    menuItems[0].addEventListener('click', () => {
        menuItems.forEach(m => m.classList.remove('active'));
        menuItems[0].classList.add('active');
        pagePayment.style.display = 'block';
        pageNewInvoice.style.display = 'none';
        pageReport.style.display = 'none';
    });

    menuItems[1].addEventListener('click', () => {
        menuItems.forEach(m => m.classList.remove('active'));
        menuItems[1].classList.add('active');
        pagePayment.style.display = 'none';
        pageNewInvoice.style.display = 'block';
        pageReport.style.display = 'none';
    });

    menuItems[2].addEventListener('click', () => {
        menuItems.forEach(m => m.classList.remove('active'));
        menuItems[2].classList.add('active');
        pagePayment.style.display = 'none';
        pageNewInvoice.style.display = 'none';
        pageReport.style.display = 'block';
        loadReportData(); 
    });
}

// ==========================================
// 🌟 ดึงข้อมูลและระบบ Filter ลูกค้าตามเซลล์
// ==========================================
function fetchInitialData() {
    const salesSelect = document.getElementById('salesSelect');
    const newSales = document.getElementById('newSales');
    const filterExportSales = document.getElementById('filterExportSales');

    salesSelect.innerHTML = '<option>กำลังโหลด...</option>';
    newSales.innerHTML = '<option>กำลังโหลด...</option>';
    filterExportSales.innerHTML = '<option>กำลังโหลด...</option>';

    fetch(API_URL + "?action=getInitialData")
        .then(response => response.json())
        .then(result => {
            if(result.status === 'success') {
                globalCustomers = result.customers; 

                salesSelect.innerHTML = '<option value="">-- เลือกเซลล์ --</option>';
                newSales.innerHTML = '<option value="">-- เลือกเซลล์ --</option>';
                filterExportSales.innerHTML = '<option value="">-- ทั้งหมด --</option>';
                
                result.sales.forEach(sale => {
                    salesSelect.innerHTML += `<option value="${sale}">${sale}</option>`;
                    newSales.innerHTML += `<option value="${sale}">${sale}</option>`;
                    filterExportSales.innerHTML += `<option value="${sale}">${sale}</option>`;
                });

                renderCustomerDropdown(''); 
                renderExportCustomerDropdown(''); 
            }
        })
        .catch(error => console.error('Error:', error));
}

function renderCustomerDropdown(filterSalesName) {
    const customerSelect = document.getElementById('customerSelect');
    customerSelect.innerHTML = '<option value="">-- เลือกลูกค้า --</option>';
    globalCustomers.forEach(cus => {
        if (!filterSalesName || cus.saleName === filterSalesName) {
            customerSelect.innerHTML += `<option value="${cus.code}">[${cus.code}] ${cus.name}</option>`;
        }
    });
}

function renderExportCustomerDropdown(filterSalesName) {
    const filterCus = document.getElementById('filterExportCustomer');
    filterCus.innerHTML = '<option value="">-- ทั้งหมด --</option>';
    globalCustomers.forEach(cus => {
        if (!filterSalesName || cus.saleName === filterSalesName) {
            filterCus.innerHTML += `<option value="${cus.code}">[${cus.code}] ${cus.name}</option>`;
        }
    });
}

document.getElementById('salesSelect').addEventListener('change', (e) => renderCustomerDropdown(e.target.value));
document.getElementById('filterExportSales').addEventListener('change', (e) => renderExportCustomerDropdown(e.target.value));

// ==========================================
// ระบบค้นหาบิล
// ==========================================
document.querySelector('.toolbar .btn-primary').addEventListener('click', () => {
    const customerSelect = document.getElementById('customerSelect');
    const cusCode = customerSelect.value;
    
    if (!cusCode) {
        alert("กรุณาเลือกลูกค้าก่อนกดค้นหาครับ");
        return;
    }

    const tbody = document.querySelector('table tbody');
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">กำลังค้นหาข้อมูล... ⏳</td></tr>';

    fetch(API_URL + "?action=getInvoices&cusCode=" + cusCode)
        .then(response => response.json())
        .then(result => {
            if(result.status === 'success') {
                tbody.innerHTML = ''; 
                
                if (result.data.length === 0) {
                     tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">ไม่พบข้อมูลบิลของลูกค้ารายนี้</td></tr>';
                     document.getElementById('payAmount').value = '';
                     return;
                }

                result.data.forEach(inv => {
                    let isPaid = (inv.status === "Paid (จ่ายครบ)");

                    let checkboxHTML = isPaid 
                        ? `<span style="color: #28a745; font-weight: bold;">✅</span>` 
                        : `<input type="checkbox" class="invoice-check" value="${inv.docNo}" data-amount="${inv.remaining}">`;

                    let slipHTML = inv.slipLink 
                        ? `<a href="${inv.slipLink}" target="_blank" style="font-size: 12px; color: #007bff; text-decoration: underline;">ดูสลิป</a>` 
                        : `-`;

                    let statusColor = isPaid ? "color: green; font-weight: bold;" : (inv.status === "Partial (ทยอยจ่าย)" ? "color: darkorange;" : "color: red;");

                    let row = `<tr>
                        <td style="text-align:center;">${checkboxHTML}</td>
                        <td>${inv.docNo}</td>
                        <td>${inv.dueDate}</td>
                        <td class="text-right">${inv.balance}</td>
                        <td class="text-right">${inv.remaining}</td>
                        <td style="text-align:center;">
                            <span style="${statusColor}">${inv.status}</span><br>
                            ${slipHTML}
                        </td>
                        <td style="color: #7f8c8d; font-size: 12px;">${inv.invoiceRemark}</td>
                    </tr>`;
                    tbody.innerHTML += row;
                });

                document.querySelectorAll('.invoice-check').forEach(checkbox => {
                    checkbox.addEventListener('change', () => {
                        let total = 0;
                        document.querySelectorAll('.invoice-check:checked').forEach(checkedBox => {
                            let amountText = checkedBox.getAttribute('data-amount') || "0";
                            let cleanAmount = amountText.replace(/,/g, '');
                            total += parseFloat(cleanAmount);
                        });
                        document.getElementById('payAmount').value = total > 0 ? total.toFixed(2) : '';
                    });
                });
            }
        })
        .catch(error => {
            console.error('Error:', error);
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:red;">เกิดข้อผิดพลาดในการโหลดข้อมูล</td></tr>';
        });
});

// ==========================================
// ระบบบันทึกรับชำระเงิน
// ==========================================
document.getElementById('btnSave').addEventListener('click', () => {
    const customerSelect = document.getElementById('customerSelect');
    const cusCode = customerSelect.value;
    const payAmountInput = document.getElementById('payAmount');
    const payRemarkInput = document.getElementById('payRemark'); 
    const payAmount = parseFloat(payAmountInput.value);
    const slipFile = document.getElementById('slipFile').files[0];

    if (!cusCode) return alert("❌ กรุณาเลือกลูกค้าก่อนครับ");
    if (!payAmount || payAmount <= 0) return alert("❌ กรุณากรอกยอดเงินให้ถูกต้องครับ");
    if (!slipFile) return alert("❌ กรุณาแนบรูปสลิปด้วยครับ");

    let selectedInvoices = [];
    document.querySelectorAll('.invoice-check:checked').forEach(checkbox => {
        selectedInvoices.push(checkbox.value);
    });
    if (selectedInvoices.length === 0) return alert("❌ กรุณาติ๊กช่องสี่เหลี่ยมหน้าบิลที่ต้องการจ่ายด้วยครับ");

    const btnSave = document.getElementById('btnSave');
    const originalBtnText = btnSave.innerHTML;
    btnSave.innerHTML = "⏳ กำลังบันทึกและอัปโหลดสลิป...";
    btnSave.disabled = true;

    const reader = new FileReader();
    reader.onload = function(e) {
        const base64Data = e.target.result.split(',')[1];
        const payload = {
            action: 'savePayment',
            cusCode: cusCode,
            payAmount: payAmount,
            remark: payRemarkInput.value, 
            invoices: selectedInvoices,
            fileData: base64Data,
            fileName: slipFile.name,
            mimeType: slipFile.type
        };

        fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify(payload)
        })
        .then(response => response.json())
        .then(result => {
            btnSave.innerHTML = originalBtnText;
            btnSave.disabled = false;
            if (result.status === 'success') {
                alert("✅ บันทึกรับชำระและอัปโหลดสลิปเรียบร้อยแล้ว!");
                payAmountInput.value = '';
                payRemarkInput.value = ''; 
                document.getElementById('slipFile').value = '';
                document.querySelector('.toolbar .btn-primary').click();
            } else {
                alert("❌ เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: " + result.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            btnSave.innerHTML = originalBtnText;
            btnSave.disabled = false;
            alert("❌ อินเทอร์เน็ตมีปัญหา หรือเกิดข้อผิดพลาดในการเชื่อมต่อ");
        });
    };
    reader.readAsDataURL(slipFile); 
});

// ==========================================
// 🌟 ระบบ Auto-fill (ดึงข้อมูลอัตโนมัติหน้าบิลใหม่)
// ==========================================
document.getElementById('newCusCode').addEventListener('input', function() {
    let typedCode = this.value.trim().toUpperCase(); 
    this.value = typedCode; 

    let found = globalCustomers.find(c => c.code === typedCode);
    
    if (found) {
        document.getElementById('newCusName').value = found.name;
        document.getElementById('newSales').value = found.saleName || ''; 
    } else {
        document.getElementById('newCusName').value = '';
    }
});

// ==========================================
// ระบบบันทึกบิลใหม่ 
// ==========================================
document.getElementById('btnSaveNewInvoice').addEventListener('click', () => {
    const sales = document.getElementById('newSales').value;
    const cusCode = document.getElementById('newCusCode').value;
    const cusName = document.getElementById('newCusName').value;
    const docNo = document.getElementById('newDocNo').value;
    const refSO = document.getElementById('newRefSO').value;
    const dueDate = document.getElementById('newDueDate').value;
    const balance = document.getElementById('newBalance').value;
    const invoiceRemark = document.getElementById('newInvoiceRemark').value;

    if (!sales || !cusCode || !cusName || !docNo || !dueDate || !balance) {
        return alert("❌ กรุณากรอกข้อมูลให้ครบทุกช่อง (ช่องอ้างอิง SO เว้นว่างได้ครับ)");
    }

    const btn = document.getElementById('btnSaveNewInvoice');
    btn.innerHTML = "⏳ กำลังบันทึกข้อมูล...";
    btn.disabled = true;

    fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'addInvoice',
            sales: sales,
            cusCode: cusCode,
            cusName: cusName,
            docNo: docNo,
            refSO: refSO, 
            dueDate: dueDate,
            balance: balance,
            invoiceRemark: invoiceRemark
        })
    })
    .then(res => res.json())
    .then(result => {
        btn.innerHTML = "💾 บันทึกข้อมูลบิลใหม่";
        btn.disabled = false;
        if (result.status === 'success') {
            alert("✅ บันทึกบิลใหม่ลงฐานข้อมูลเรียบร้อยแล้ว!");
            document.getElementById('newDocNo').value = '';
            document.getElementById('newRefSO').value = '';
            document.getElementById('newBalance').value = '';
            document.getElementById('newInvoiceRemark').value = '';
            fetchInitialData(); 
        }
    })
    .catch(err => {
        console.error(err);
        btn.innerHTML = "💾 บันทึกข้อมูลบิลใหม่";
        btn.disabled = false;
        alert("❌ เกิดข้อผิดพลาดในการเชื่อมต่อ");
    });
});

// ==========================================
// 🌟 ระบบรายงาน (Report Dashboard)
// ==========================================

function formatMoney(amount) {
    return Number(amount).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

function loadReportData() {
    const btnRefresh = document.getElementById('btnRefreshReport');
    btnRefresh.innerHTML = "⏳ กำลังโหลดข้อมูล...";
    btnRefresh.disabled = true;

    fetch(API_URL + "?action=getReportData")
        .then(response => response.json())
        .then(result => {
            btnRefresh.innerHTML = "🔄 โหลดข้อมูลล่าสุด";
            btnRefresh.disabled = false;

            if (result.status === 'success') {
                document.getElementById('repTotalBalance').innerText = formatMoney(result.summary.balance);
                document.getElementById('repTotalPaid').innerText = formatMoney(result.summary.paid);
                document.getElementById('repTotalRemaining').innerText = formatMoney(result.summary.remaining);
                document.getElementById('repUnpaidCount').innerText = result.summary.unpaidCount + " บิล";

                let debtorsHTML = '';
                if (result.topDebtors.length === 0) {
                    debtorsHTML = '<tr><td colspan="2" style="text-align: center; padding: 10px;">ไม่มีลูกหนี้ค้างชำระ 🎉</td></tr>';
                } else {
                    result.topDebtors.forEach(d => {
                        debtorsHTML += `<tr>
                            <td style="padding: 10px; border-bottom: 1px solid #eee;">${d.name}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #e74c3c; font-weight: bold;">${formatMoney(d.remaining)}</td>
                        </tr>`;
                    });
                }
                document.getElementById('repTopDebtors').innerHTML = debtorsHTML;

                let salesHTML = '';
                result.salesPerformance.forEach(s => {
                    salesHTML += `<tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${s.name}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #2ecc71; font-weight: bold;">${formatMoney(s.paid)}</td>
                    </tr>`;
                });
                document.getElementById('repSalesPerf').innerHTML = salesHTML;

                let recentHTML = '';
                if (!result.recentTransactions || result.recentTransactions.length === 0) {
                    recentHTML = '<tr><td colspan="6" style="text-align: center; padding: 10px;">ยังไม่มีประวัติการรับชำระเงินในระบบ</td></tr>';
                } else {
                    result.recentTransactions.forEach(t => {
                        let slipBtn = t.slipLink ? `<a href="${t.slipLink}" target="_blank" style="color: #007bff; text-decoration: underline; font-weight: bold;">ดูสลิป 📝</a>` : '-';
                        
                        recentHTML += `<tr>
                            <td style="padding: 10px; border-bottom: 1px solid #eee;">${t.dateStr}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee;">${t.docNo}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee;">${t.customer}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #2ecc71; font-weight: bold;">${formatMoney(t.paidAmount)}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${slipBtn}</td>
                            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #7f8c8d;">${t.remark}</td> 
                        </tr>`;
                    });
                }
                document.getElementById('repRecentTrans').innerHTML = recentHTML;
            }
        })
        .catch(error => {
            console.error('Error:', error);
            btnRefresh.innerHTML = "🔄 โหลดข้อมูลล่าสุด";
            btnRefresh.disabled = false;
            alert("เกิดข้อผิดพลาดในการโหลดรายงาน");
        });
}

document.getElementById('btnRefreshReport').addEventListener('click', loadReportData);

// ==========================================
// 🌟 ระบบดาวน์โหลด Excel
// ==========================================
document.getElementById('btnExportExcel').addEventListener('click', () => {
    const sales = document.getElementById('filterExportSales').value;
    const cusCode = document.getElementById('filterExportCustomer').value;
    const startDate = document.getElementById('filterExportStartDate').value;
    const endDate = document.getElementById('filterExportEndDate').value;
    
    const btn = document.getElementById('btnExportExcel');
    const oldText = btn.innerHTML;
    btn.innerHTML = "⏳ กำลังเตรียมไฟล์...";
    btn.disabled = true;
    
    let url = `${API_URL}?action=getExportData&sales=${encodeURIComponent(sales)}&cusCode=${encodeURIComponent(cusCode)}&startDate=${startDate}&endDate=${endDate}`;
    
    fetch(url)
        .then(res => res.json())
        .then(result => {
            btn.innerHTML = oldText;
            btn.disabled = false;
            
            if(result.status === 'success') {
                if(result.data.length === 0) {
                    return alert("❌ ไม่มีข้อมูลที่ตรงกับเงื่อนไขที่คุณเลือกครับ");
                }
                
                // เตรียมหัวตาราง
                let wsData = [
                    ["วันที่จ่าย", "Doc. No.", "รหัสลูกค้า", "ชื่อลูกค้า", "เซลล์", "ยอดหนี้", "ยอดรับชำระ", "คงเหลือ", "สถานะ", "หมายเหตุการจ่าย", "สลิป"]
                ];
                
                // นำข้อมูลยัดใส่แถว
                result.data.forEach(item => {
                    let row = [
                        item.dateStr, item.docNo, item.cusCode, item.cusName, item.sales,
                        item.balance, item.paid, item.remaining, item.status, item.remark,
                        item.slipLink ? { t: 's', v: 'ดูสลิป', l: { Target: item.slipLink } } : '-'
                    ];
                    wsData.push(row);
                });
                
                let ws = XLSX.utils.aoa_to_sheet(wsData);
                
                ws['!cols'] = [
                    {wch: 15}, {wch: 15}, {wch: 10}, {wch: 25}, {wch: 15}, 
                    {wch: 12}, {wch: 12}, {wch: 12}, {wch: 15}, {wch: 20}, {wch: 10}
                ];
                
                let wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Payment_Report");
                
                let fileName = `Report_${new Date().getTime()}.xlsx`;
                XLSX.writeFile(wb, fileName);
            }
        })
        .catch(err => {
            console.error(err);
            btn.innerHTML = oldText;
            btn.disabled = false;
            alert("❌ เกิดข้อผิดพลาดในการดาวน์โหลดข้อมูล");
        });
});
