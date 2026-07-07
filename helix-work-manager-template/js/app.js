document.addEventListener("DOMContentLoaded", async () => {
    await hDB.open();
    setupGlobalListeners();
    registerViews();
    Router.navigate("dashboard");
});

function setupGlobalListeners() {
    document.querySelectorAll(".nav-item").forEach(btn => {
        btn.addEventListener("click", () => {
            Router.navigate(btn.getAttribute("data-route"));
        });
    });
    
    document.getElementById("theme-toggle").addEventListener("click", () => {
        const doc = document.documentElement;
        const nextTheme = doc.getAttribute("data-theme") === "dark" ? "light" : "dark";
        doc.setAttribute("data-theme", nextTheme);
        document.getElementById("theme-toggle").innerHTML = `<i data-lucide="${nextTheme === 'dark' ? 'sun' : 'moon'}"></i>`;
        lucide.createIcons();
    });
}

function registerViews() {
    // --- DASHBOARD ROUTE ---
    Router.add("dashboard", async (container) => {
        const works = await hDB.getAll("works");
        const companies = await hDB.getAll("companies");
        works.sort((a,b) => b.timestamp - a.timestamp);

        let listHTML = "";
        if(works.length === 0) {
            listHTML = `<div style="text-align:center; padding:40px; color:var(--text-muted)">No work records found.</div>`;
        } else {
            works.slice(0, 15).forEach(w => {
                const comp = companies.find(c => c.id === w.companyId) || { name: "Unknown Client" };
                listHTML += `
                    <div class="card card-clickable work-item-row" data-id="${w.id}">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <h4 style="font-size:1.05rem; font-weight:600; margin-bottom:4px;">${comp.name}</h4>
                                <p style="font-size:0.85rem; color:var(--text-muted)">SN: ${w.serialNumber} • Size: ${w.threadSize}</p>
                                <p style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">${w.date}</p>
                            </div>
                            <span class="badge badge-${w.paymentStatus.toLowerCase()}">${w.paymentStatus}</span>
                        </div>
                    </div>`;
            });
        }

        container.innerHTML = `
            <div style="margin-bottom:24px;">
                <h2 style="font-size:1.5rem; font-weight:700;">Recent Work History</h2>
                <p style="color:var(--text-muted); font-size:0.9rem;">Real-time industrial logs</p>
            </div>
            ${listHTML}
        `;

        container.querySelectorAll(".work-item-row").forEach(el => {
            el.addEventListener("click", () => Router.navigate("work-details", el.getAttribute("data-id")));
        });
    });

    // --- ADD WORK ROUTE ---
    Router.add("add-work", async (container, prefillData) => {
        const autoSN = await Utils.generateSerialNumber();
        const companies = await hDB.getAll("companies");

        container.innerHTML = `
            <form id="work-form" class="grid-2">
                <div>
                    <div class="card">
                        <div class="form-section-title">Client Information</div>
                        <div class="form-group">
                            <label>Company Name *</label>
                            <input type="text" id="inp-company" value="${prefillData?.companyName || ''}" required autocomplete="off">
                            <div id="autocomplete-box" class="autocomplete-suggestions" style="display:none;"></div>
                        </div>
                        <div class="form-group">
                            <label>Contact Person</label>
                            <input type="text" id="inp-contact" value="${prefillData?.contact || ''}">
                        </div>
                        <div class="form-group">
                            <label>Phone Number</label>
                            <input type="tel" id="inp-phone" value="${prefillData?.phone || ''}">
                        </div>
                    </div>
                </div>
                <div>
                    <div class="card">
                        <div class="form-section-title">Job Technical Matrix</div>
                        <div class="form-group">
                            <label>Serial Number *</label>
                            <input type="text" id="inp-serial" value="${autoSN}" required>
                        </div>
                        <div class="grid-2">
                            <div class="form-group">
                                <label>Repair Date *</label>
                                <input type="date" id="inp-date" value="${new Date().toISOString().split('T')[0]}" required>
                            </div>
                            <div class="form-group">
                                <label>Machine Name *</label>
                                <input type="text" id="inp-machine" required placeholder="CNC Lathe">
                            </div>
                        </div>
                        <div class="grid-3">
                            <div class="form-group">
                                <label>Thread Size *</label>
                                <input type="text" id="inp-thread" required placeholder="M12">
                            </div>
                            <div class="form-group">
                                <label>Helicoils Used *</label>
                                <input type="number" id="inp-helicoils" required value="1">
                            </div>
                            <div class="form-group">
                                <label>Net Amount * (₹)</label>
                                <input type="number" id="inp-amount" required step="0.01">
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Payment State</label>
                            <select id="inp-status">
                                <option value="Pending">Pending</option>
                                <option value="Paid">Paid</option>
                                <option value="Partial">Partial</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Digital Bill Payload</label>
                            <input type="file" id="inp-file" accept="image/*,application/pdf">
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <i data-lucide="shield-check"></i> Commit Entry to Ledger
                        </button>
                    </div>
                </div>
            </form>
        `;

        const compInp = document.getElementById("inp-company");
        const suggestBox = document.getElementById("autocomplete-box");
        
        compInp.addEventListener("input", () => {
            const val = compInp.value.toLowerCase();
            suggestBox.innerHTML = "";
            if(!val) { suggestBox.style.display = "none"; return; }
            const matches = companies.filter(c => c.name.toLowerCase().includes(val));
            if(matches.length === 0) { suggestBox.style.display = "none"; return; }
            
            matches.forEach(m => {
                const div = document.createElement("div");
                div.className = "suggestion-item";
                div.textContent = m.name;
                div.addEventListener("click", () => {
                    compInp.value = m.name;
                    document.getElementById("inp-contact").value = m.contactPerson || '';
                    document.getElementById("inp-phone").value = m.phone || '';
                    suggestBox.style.display = "none";
                });
                suggestBox.appendChild(div);
            });
            suggestBox.style.display = "block";
        });

        document.getElementById("work-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const allWorks = await hDB.getAll("works");
            const targetSerial = document.getElementById("inp-serial").value.trim();
            
            if(allWorks.some(w => w.serialNumber === targetSerial)) {
                Utils.toast("Database Error: Duplicate Serial Number encountered.");
                return;
            }

            let compName = compInp.value.trim();
            let matchedComp = companies.find(c => c.name.toLowerCase() === compName.toLowerCase());
            if(!matchedComp) {
                matchedComp = {
                    id: "COMP-" + Date.now(),
                    name: compName,
                    contactPerson: document.getElementById("inp-contact").value.trim(),
                    phone: document.getElementById("inp-phone").value.trim()
                };
                await hDB.saveRecord("companies", matchedComp);
            }

            const workRecord = {
                id: "WORK-" + Date.now(),
                companyId: matchedComp.id,
                serialNumber: targetSerial,
                date: document.getElementById("inp-date").value,
                machineName: document.getElementById("inp-machine").value.trim(),
                threadSize: document.getElementById("inp-thread").value.trim(),
                helicoils: parseInt(document.getElementById("inp-helicoils").value, 10),
                amount: parseFloat(document.getElementById("inp-amount").value),
                paymentStatus: document.getElementById("inp-status").value,
                timestamp: Date.now()
            };

            await hDB.saveRecord("works", workRecord);

            const fileEl = document.getElementById("inp-file");
            if(fileEl.files.length > 0) {
                const fileObj = await Utils.fileToBlob(fileEl.files[0]);
                await hDB.saveRecord("bills", { workId: workRecord.id, file: fileObj });
            }

            Utils.toast("Ledger updated.");
            Router.navigate("dashboard");
        });
    });

    // --- INSTANT SEARCH ROUTE ---
    Router.add("search", async (container) => {
        container.innerHTML = `
            <div class="card" style="padding:16px;">
                <div style="display:flex; align-items:center; gap:12px; background:var(--input-bg); padding:4px 16px; border-radius:var(--radius-md); border:1px solid var(--border)">
                    <i data-lucide="search" style="color:var(--text-muted)"></i>
                    <input type="text" id="live-search" placeholder="Query anything..." style="border:none; background:transparent; padding:12px 0;" autofocus>
                </div>
            </div>
            <div id="search-outputs"></div>
        `;

        const searchInp = document.getElementById("live-search");
        const outputs = document.getElementById("search-outputs");
        const works = await hDB.getAll("works");
        const companies = await hDB.getAll("companies");

        searchInp.addEventListener("input", () => {
            const query = searchInp.value.toLowerCase().trim();
            outputs.innerHTML = "";
            if(!query) return;

            const results = works.filter(w => {
                const comp = companies.find(c => c.id === w.companyId) || {name: ""};
                return w.serialNumber.toLowerCase().includes(query) ||
                       comp.name.toLowerCase().includes(query) ||
                       w.machineName.toLowerCase().includes(query) ||
                       w.threadSize.toLowerCase().includes(query);
            });

            results.forEach(w => {
                const comp = companies.find(c => c.id === w.companyId) || {name: "Unknown"};
                const item = document.createElement("div");
                item.className = "card card-clickable";
                item.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%">
                        <div>
                            <h4>${comp.name}</h4>
                            <p style="font-size:0.85rem; color:var(--text-muted)">${w.serialNumber} • ${w.threadSize}</p>
                        </div>
                        <div><strong>${Utils.formatCurrency(w.amount)}</strong></div>
                    </div>`;
                item.addEventListener("click", () => Router.navigate("work-details", w.id));
                outputs.appendChild(item);
            });
            lucide.createIcons();
        });
    });

    // --- WORK DETAILS ROUTE ---
    Router.add("work-details", async (container, workId) => {
        const work = await hDB.getById("works", workId);
        const company = await hDB.getById("companies", work.companyId);
        const bill = await hDB.getById("bills", workId);

        container.innerHTML = `
            <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border); padding-bottom:16px; margin-bottom:20px;">
                    <div>
                        <h2>Record Entry Details</h2>
                    </div>
                    <span class="badge badge-${work.paymentStatus.toLowerCase()}">${work.paymentStatus}</span>
                </div>
                <div class="grid-2" style="font-size:0.95rem; line-height:2;">
                    <div><strong>Serial Code:</strong> ${work.serialNumber}</div>
                    <div><strong>Company Client:</strong> ${company.name}</div>
                    <div><strong>Contact Person:</strong> ${company.contactPerson || 'N/A'}</div>
                    <div><strong>Phone Line:</strong> ${company.phone || 'N/A'}</div>
                    <div><strong>Date Logged:</strong> ${work.date}</div>
                    <div><strong>Machine Name:</strong> ${work.machineName}</div>
                    <div><strong>Thread Calibration:</strong> ${work.threadSize}</div>
                    <div><strong>Helicoils Driven:</strong> ${work.helicoils}</div>
                    <div><strong>Ledger Value:</strong> ${Utils.formatCurrency(work.amount)}</div>
                </div>
                <div style="margin-top:30px; display:flex; gap:12px;">
                    ${bill ? `<button id="btn-view-bill" class="btn btn-secondary" style="width:auto;"><i data-lucide="eye"></i> View Bill</button>` : ''}
                    <button id="btn-del-work" class="btn btn-secondary" style="width:auto; color:var(--pending)"><i data-lucide="trash-2"></i> Delete</button>
                </div>
            </div>
        `;

        if(bill) {
            document.getElementById("btn-view-bill").addEventListener("click", () => {
                const win = window.open();
                win.document.write(`<iframe src="${bill.file.data}" frameborder="0" style="width:100%; height:100%;" allowfullscreen></iframe>`);
            });
        }

        document.getElementById("btn-del-work").addEventListener("click", async () => {
            if(confirm("Confirm structural deletion of this database entry?")) {
                await hDB.deleteRecord("works", workId);
                await hDB.deleteRecord("bills", workId);
                Utils.toast("Record deleted.");
                Router.navigate("dashboard");
            }
        });
    });

    // --- COMPANIES ROUTE ---
    Router.add("companies", async (container) => {
        const companies = await hDB.getAll("companies");
        const works = await hDB.getAll("works");
        companies.sort((a,b) => a.name.localeCompare(b.name));

        let html = `<h2 style="margin-bottom:20px;">Corporate Accounts</h2>`;
        companies.forEach(c => {
            const compWorks = works.filter(w => w.companyId === c.id);
            const totalRev = compWorks.reduce((acc, curr) => acc + curr.amount, 0);
            html += `
                <div class="card card-clickable company-row" data-id="${c.id}">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <h3>${c.name}</h3>
                            <p style="color:var(--text-muted); font-size:0.85rem;">Total Executed Jobs: ${compWorks.length}</p>
                        </div>
                        <div style="font-weight:700; color:var(--primary);">${Utils.formatCurrency(totalRev)}</div>
                    </div>
                </div>`;
        });
        container.innerHTML = html;

        container.querySelectorAll(".company-row").forEach(el => {
            el.addEventListener("click", () => Router.navigate("company-profile", el.getAttribute("data-id")));
        });
    });

    // --- COMPANY PROFILE ROUTE ---
    Router.add("company-profile", async (container, id) => {
        const comp = await hDB.getById("companies", id);
        const works = await hDB.getAll("works");
        const compWorks = works.filter(w => w.companyId === id);

        container.innerHTML = `
            <div class="card">
                <h2>${comp.name}</h2>
                <p style="color:var(--text-muted)">Ph: ${comp.phone || 'None'}</p>
                <div style="margin-top:20px; display:flex; gap:12px;">
                    <a href="tel:${comp.phone}" class="btn btn-secondary" style="width:auto;"><i data-lucide="phone"></i> Call</a>
                    <button id="quick-add" class="btn btn-primary" style="width:auto;"><i data-lucide="plus"></i> Log Task</button>
                </div>
            </div>
            <h3>Historical Work Ledger</h3><br>
            <div id="hist-ledger"></div>
        `;

        const ledger = document.getElementById("hist-ledger");
        compWorks.forEach(w => {
            const row = document.createElement("div");
            row.className = "card card-clickable";
            row.innerHTML = `<div><strong>${w.serialNumber}</strong> - ${w.date}</div><div>${Utils.formatCurrency(w.amount)}</div>`;
            row.addEventListener("click", () => Router.navigate("work-details", w.id));
            ledger.appendChild(row);
        });

        document.getElementById("quick-add").addEventListener("click", () => {
            Router.navigate("add-work", { companyName: comp.name, contact: comp.contactPerson, phone: comp.phone });
        });
    });

    // --- AUTOMATED REPORTS ANALYTICS CALCULATOR (V2) ---
    Router.add("reports", async (container) => {
        let timeFrame = "monthly"; 
        let displayMode = "chart";  

        const works = await hDB.getAll("works");

        function calculateMetrics() {
            let total = 0;
            let pending = 0;
            let completed = 0;

            works.forEach(w => {
                total += w.amount;
                if (w.paymentStatus === "Pending") {
                    pending += w.amount;
                } else if (w.paymentStatus === "Paid") {
                    completed += w.amount;
                } else if (w.paymentStatus === "Partial") {
                    completed += (w.amount / 2);
                    pending += (w.amount / 2);
                }
            });
            return { total, pending, completed };
        }

        function getAggregatedData() {
            const currentYear = new Date().getFullYear();
            const previousYear = currentYear - 1;

            if (timeFrame === "monthly") {
                const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                return months.map((name, index) => {
                    const currentYearValue = works
                        .filter(w => {
                            const d = new Date(w.date);
                            return d.getFullYear() === currentYear && d.getMonth() === index;
                        })
                        .reduce((sum, w) => sum + w.amount, 0);

                    const previousYearValue = works
                        .filter(w => {
                            const d = new Date(w.date);
                            return d.getFullYear() === previousYear && d.getMonth() === index;
                        })
                        .reduce((sum, w) => sum + w.amount, 0);

                    return { label: name, value: currentYearValue, compareValue: previousYearValue };
                });
            } else {
                const years = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear];
                return years.map(yr => {
                    const value = works
                        .filter(w => new Date(w.date).getFullYear() === yr)
                        .reduce((sum, w) => sum + w.amount, 0);
                    
                    const compareValue = works
                        .filter(w => new Date(w.date).getFullYear() === (yr - 1))
                        .reduce((sum, w) => sum + w.amount, 0);

                    return { label: yr.toString(), value, compareValue };
                });
            }
        }

        function renderViewStructure() {
            const metrics = calculateMetrics();
            
            container.innerHTML = `
                <div style="margin-bottom:24px;">
                    <h2>System Analytics</h2>
                    <p style="color:var(--text-muted); font-size:0.9rem;">Real-time business audits</p>
                </div>

                <div class="metrics-strip">
                    <div class="card" style="border-left: 4px solid var(--primary); margin-bottom:0;">
                        <div style="color:var(--text-muted); font-size:0.8rem; font-weight:600; text-transform:uppercase;">Total Amount</div>
                        <div style="font-size:1.6rem; font-weight:700; margin-top:6px; color:var(--text-main)">${Utils.formatCurrency(metrics.total)}</div>
                    </div>
                    <div class="card" style="border-left: 4px solid var(--pending); margin-bottom:0;">
                        <div style="color:var(--text-muted); font-size:0.8rem; font-weight:600; text-transform:uppercase;">Pending</div>
                        <div style="font-size:1.6rem; font-weight:700; margin-top:6px; color:var(--pending)">${Utils.formatCurrency(metrics.pending)}</div>
                    </div>
                    <div class="card" style="border-left: 4px solid var(--success); margin-bottom:0;">
                        <div style="color:var(--text-muted); font-size:0.8rem; font-weight:600; text-transform:uppercase;">Completed</div>
                        <div style="font-size:1.6rem; font-weight:700; margin-top:6px; color:var(--success)">${Utils.formatCurrency(metrics.completed)}</div>
                    </div>
                </div>

                <div class="grid-2" style="gap:16px; margin-bottom: 16px;">
                    <div class="report-toggle-container" style="margin-bottom:0;">
                        <span style="font-size:0.85rem; font-weight:600; padding-left:8px;">Scope</span>
                        <div class="segmented-control">
                            <button class="segment-btn ${timeFrame === 'monthly' ? 'active' : ''}" id="toggle-monthly">Monthly</button>
                            <button class="segment-btn ${timeFrame === 'yearly' ? 'active' : ''}" id="toggle-yearly">Yearly</button>
                        </div>
                    </div>
                    
                    <div class="report-toggle-container" style="margin-bottom:0;">
                        <span style="font-size:0.85rem; font-weight:600; padding-left:8px;">Display</span>
                        <div class="segmented-control">
                            <button class="segment-btn ${displayMode === 'chart' ? 'active' : ''}" id="toggle-chart">Chart</button>
                            <button class="segment-btn ${displayMode === 'table' ? 'active' : ''}" id="toggle-table">Table</button>
                        </div>
                    </div>
                </div>

                <div id="report-output-canvas"></div>
            `;

            attachControlListeners();
            renderOutputContent();
        }

        function renderOutputContent() {
            const canvas = document.getElementById("report-output-canvas");
            const dataSet = getAggregatedData();

            if (displayMode === "chart") {
                const maxValue = Math.max(...dataSet.map(d => Math.max(d.value, d.compareValue)), 1000);
                const svgHeight = 220;
                const paddingLeft = 60;
                const paddingBottom = 30;
                const graphHeight = svgHeight - paddingBottom;
                
                let barsHTML = "";
                let gridLines = "";

                for(let i = 0; i <= 4; i++) {
                    const yPos = (graphHeight / 4) * i;
                    const valueLabel = (maxValue - (maxValue / 4) * i).toFixed(0);
                    gridLines += `
                        <line x1="${paddingLeft}" y1="${yPos}" x2="100%" y2="${yPos}" stroke="var(--border)" stroke-width="1" stroke-dasharray="4"/>
                        <text x="${paddingLeft - 10}" y="${yPos + 4}" text-anchor="end" class="chart-axis-label">${valueLabel}</text>
                    `;
                }

                dataSet.forEach((d, idx) => {
                    const xPctLeft = paddingLeft + (idx * (100 - paddingLeft) / dataSet.length);
                    const blockWidth = ((100 - paddingLeft) / dataSet.length) * 0.7;

                    const currentBarHeight = (d.value / maxValue) * graphHeight;
                    const compareBarHeight = (d.compareValue / maxValue) * graphHeight;

                    const curY = graphHeight - currentBarHeight;
                    const compY = graphHeight - compareBarHeight;
                    const halfWidth = blockWidth / 2;

                    barsHTML += `
                        <rect x="${xPctLeft}%" y="${compY}" width="${halfWidth}%" height="${compareBarHeight}" class="chart-bar chart-bar-secondary" rx="2"></rect>
                        <rect x="${xPctLeft + halfWidth}%" y="${curY}" width="${halfWidth}%" height="${currentBarHeight}" class="chart-bar" rx="2"></rect>
                        <text x="${xPctLeft + (blockWidth/2)}%" y="${svgHeight - 10}" text-anchor="middle" class="chart-axis-label">${d.label}</text>
                    `;
                });

                canvas.innerHTML = `
                    <div class="card chart-container">
                        <svg width="100%" height="${svgHeight}">
                            ${gridLines}
                            ${barsHTML}
                        </svg>
                    </div>
                `;
            } else {
                let rowsHTML = "";
                dataSet.forEach(d => {
                    const variation = d.compareValue > 0 ? (((d.value - d.compareValue) / d.compareValue) * 100).toFixed(1) : '100';
                    const isPositive = d.value >= d.compareValue;
                    
                    rowsHTML += `
                        <tr>
                            <td style="font-weight:600;">${d.label}</td>
                            <td style="font-weight:700; color:var(--primary)">${Utils.formatCurrency(d.value)}</td>
                            <td style="color:var(--text-muted)">${Utils.formatCurrency(d.compareValue)}</td>
                            <td style="font-weight:600; color:${isPositive ? 'var(--success)' : 'var(--pending)'}">
                                ${isPositive ? '↑' : '↓'} ${Math.abs(variation)}%
                            </td>
                        </tr>
                    `;
                });

                canvas.innerHTML = `
                    <div class="report-table-wrapper">
                        <table class="report-data-table">
                            <thead>
                                <tr>
                                    <th>Period</th>
                                    <th>Revenue</th>
                                    <th>Previous</th>
                                    <th>Shift</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHTML}</tbody>
                        </table>
                    </div>
                `;
            }
        }

        function attachControlListeners() {
            document.getElementById("toggle-monthly").addEventListener("click", () => { timeFrame = "monthly"; updateActiveControls(); });
            document.getElementById("toggle-yearly").addEventListener("click", () => { timeFrame = "yearly"; updateActiveControls(); });
            document.getElementById("toggle-chart").addEventListener("click", () => { displayMode = "chart"; updateActiveControls(); });
            document.getElementById("toggle-table").addEventListener("click", () => { displayMode = "table"; updateActiveControls(); });
        }

        function updateActiveControls() {
            document.getElementById("toggle-monthly").classList.toggle("active", timeFrame === "monthly");
            document.getElementById("toggle-yearly").classList.toggle("active", timeFrame === "yearly");
            document.getElementById("toggle-chart").classList.toggle("active", displayMode === "chart");
            document.getElementById("toggle-table").classList.toggle("active", displayMode === "table");
            renderOutputContent();
        }

        renderViewStructure();
    });
}