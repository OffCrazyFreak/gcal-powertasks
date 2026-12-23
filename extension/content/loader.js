// Content scripts cannot be modules, so this one only loads the module that does the work.
import(chrome.runtime.getURL("content/main.js"));
