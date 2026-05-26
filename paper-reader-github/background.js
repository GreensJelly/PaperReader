// Paper Reader - Background Service Worker

chrome.runtime.onInstalled.addListener(() => {
  // Initialize storage with default values
  chrome.storage.local.get(['notes', 'knowledgeBase'], (result) => {
    if (!result.notes) {
      chrome.storage.local.set({ notes: [] });
    }
    if (!result.knowledgeBase) {
      chrome.storage.local.set({ knowledgeBase: [] });
    }
  });
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveNote') {
    chrome.storage.local.get(['notes'], (result) => {
      const notes = result.notes || [];
      notes.push({
        id: Date.now(),
        content: request.content,
        source: request.source,
        title: request.title,
        timestamp: new Date().toISOString()
      });
      chrome.storage.local.set({ notes }, () => {
        sendResponse({ success: true, count: notes.length });
      });
    });
    return true; // Keep message channel open for async response
  }

  if (request.action === 'getNotes') {
    chrome.storage.local.get(['notes'], (result) => {
      sendResponse({ notes: result.notes || [] });
    });
    return true;
  }

  if (request.action === 'deleteNote') {
    chrome.storage.local.get(['notes'], (result) => {
      const notes = (result.notes || []).filter(n => n.id !== request.id);
      chrome.storage.local.set({ notes }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (request.action === 'saveToKnowledgeBase') {
    chrome.storage.local.get(['knowledgeBase'], (result) => {
      const kb = result.knowledgeBase || [];
      kb.push({
        id: Date.now(),
        term: request.term,
        definition: request.definition,
        category: request.category || 'general',
        source: request.source,
        timestamp: new Date().toISOString()
      });
      chrome.storage.local.set({ knowledgeBase: kb }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (request.action === 'getKnowledgeBase') {
    chrome.storage.local.get(['knowledgeBase'], (result) => {
      sendResponse({ knowledgeBase: result.knowledgeBase || [] });
    });
    return true;
  }

  if (request.action === 'deleteKnowledgeItem') {
    chrome.storage.local.get(['knowledgeBase'], (result) => {
      const kb = (result.knowledgeBase || []).filter(k => k.id !== request.id);
      chrome.storage.local.set({ knowledgeBase: kb }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }
});
