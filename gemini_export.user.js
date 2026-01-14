// ==UserScript==
// @name         Gemini Chat Export
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Export Gemini Chat history to Markdown (Preserves Formatting)
// @author       Antigravity
// @match        https://business.gemini.google/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    console.log("Gemini Export v1.1: Loaded");

    // --- DOM TRAVERSAL HELPERS ---

    function getRoot(node) {
        return node.shadowRoot || node;
    }

    // BFS search for a tag in Shadow DOMs
    function findInShadows(root, tagName) {
        let queue = [root];
        while (queue.length > 0) {
            let node = queue.shift();
            if (!node) continue;

            if (node.tagName && node.tagName.toLowerCase() === tagName.toLowerCase()) {
                return node;
            }

            if (node.shadowRoot) {
                Array.from(node.shadowRoot.children).forEach(c => queue.push(c));
            }
            if (node.children) {
                Array.from(node.children).forEach(c => queue.push(c));
            }
        }
        return null;
    }

    function findConversationRoot() {
        // Robust search for the main conversation container
        const app = document.querySelector('ucs-standalone-app');
        if (!app) return null;
        return findInShadows(app, 'ucs-conversation');
    }

    // --- PROPERTY EXTRACTION ---

    function getRawMarkdown(element) {
        if (!element) return null;

        // 1. Try direct 'markdown' property (Found in Deep Scan)
        if (element.markdown && typeof element.markdown === 'string') {
            return element.markdown;
        }

        // 2. Try nested markdown object (Found in ucs-text-streamer scan)
        if (element.markdown && element.markdown.markdown) {
            return element.markdown.markdown;
        }

        // 3. Fallback: Check if it's a ucs-fast-markdown and investigate its shadow
        // (Sometimes user messages might store it differently, or just be simple text)
        if (element.innerText) {
            return element.innerText;
        }

        return null;
    }

    // --- MAIN LOGIC ---

    function extractHistory() {
        const conversationRoot = findConversationRoot();
        if (!conversationRoot) {
            alert("Error: Conversation container not found. Detailed logs in console.");
            return [];
        }

        // 1. Get Title
        // Try to find the title element (usually in the header or sidebar, but often also in the main DOM)
        // From trace: div.conversation-title
        let chatTitle = "Gemini_Chat";
        const titleEl = findInShadows(document.body, 'div.conversation-title'); // Search body to be safe/broad
        if (titleEl) {
            chatTitle = titleEl.innerText.trim().replace(/[^a-zA-Z0-9\u4e00-\u9fa5-_ ]/g, '_');
        }

        const mainDiv = conversationRoot.shadowRoot.querySelector('div.main');
        if (!mainDiv) return [];

        const turns = mainDiv.querySelectorAll('div.turn');
        console.log(`Found ${turns.length} turns.`);

        let messages = [];

        turns.forEach((turn, index) => {
            // --- User Message ---
            // Structure: div.question-block -> ucs-fast-markdown
            const questionBlock = turn.querySelector('div.question-block');
            if (questionBlock) {
                // Try to find the component holding the property
                const fastMarkdown = findInShadows(questionBlock, 'ucs-fast-markdown');
                let userText = null;

                // Try property first
                if (fastMarkdown) userText = getRawMarkdown(fastMarkdown);

                // Fallback to text
                if (!userText) userText = questionBlock.innerText;

                if (userText) {
                    messages.push({ role: 'user', content: userText });
                }
            }

            // --- Bot Message ---
            // Structure: ucs-summary -> ucs-text-streamer -> ucs-response-markdown
            const summary = turn.querySelector('ucs-summary');
            if (summary) {
                const streamer = findInShadows(summary, 'ucs-text-streamer');
                if (streamer) {
                    // Try getting from streamer directly
                    let botText = getRawMarkdown(streamer);

                    // If not, dive into response-markdown
                    if (!botText) {
                        const responseMd = findInShadows(streamer, 'ucs-response-markdown');
                        if (responseMd) {
                            botText = getRawMarkdown(responseMd);
                        }
                    }

                    if (botText) {
                        messages.push({ role: 'model', content: botText });
                    }
                }
            }
        });

        return { title: chatTitle, messages: messages };
    }

    function downloadMarkdown(data) {
        if (data.messages.length === 0) {
            alert("No messages found to export.");
            return;
        }

        const dateStr = new Date().toISOString().slice(0, 10);
        let mdContent = `# ${data.title}\n\n*Exported on ${dateStr}*\n\n---\n\n`;

        data.messages.forEach(msg => {
            const roleName = msg.role === 'user' ? 'User' : 'Gemini';
            // Add extra newlines for clean markdown rendering
            mdContent += `## ${roleName}\n\n${msg.content}\n\n---\n\n`;
        });

        const blob = new Blob([mdContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        // Filename: Title_Date.md
        a.download = `${data.title}_${dateStr}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function runExport() {
        const data = extractHistory();
        console.log("Extracted Data:", data);
        downloadMarkdown(data);
    }

    function createButton() {
        const existing = document.getElementById('gemini-export-btn');
        if (existing) existing.remove();

        // Also remove debug buttons if any
        const debugBtn = document.getElementById('gemini-deep-btn');
        if (debugBtn) debugBtn.remove();

        const btn = document.createElement('button');
        btn.id = 'gemini-export-btn';
        btn.innerText = 'Export MD (v1.1)';
        btn.style.position = 'fixed';
        btn.style.top = '80px';
        btn.style.right = '20px';
        btn.style.zIndex = '9999';
        btn.style.padding = '10px 20px';
        btn.style.backgroundColor = '#1a73e8';
        btn.style.color = 'white';
        btn.style.border = 'none';
        btn.style.borderRadius = '4px';
        btn.style.cursor = 'pointer';
        btn.style.fontWeight = 'bold';
        btn.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';

        btn.onclick = runExport;

        document.body.appendChild(btn);
    }

    setTimeout(createButton, 3000);
    setInterval(() => {
        if (!document.getElementById('gemini-export-btn')) {
            createButton();
        }
    }, 5000);

})();
