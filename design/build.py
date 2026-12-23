"""Builds screens.html, the approval mockup of the toolbar menu and settings page."""
LISTS = [("To Do", "#4285f4", 42), ("Faks", "#616161", 14), ("Work", "#7cb342", 29), ("Hobbies", "#7986cb", 9), ("BEST", "#f4511e", 3)]
EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 5C5 5 2 12 2 12s3 7 10 7 10-7 10-7-3-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z"/></svg>'


def switch(on=True):
    return f'<span class="sw{" on" if on else ""}"></span>'


def popup(theme):
    rows = "".join(f'<li><i style="background:{c}"></i><b>{n}</b><span>{k} open</span><em>{EYE}</em></li>' for n, c, k in LISTS)
    return f'''<div class="win popup {theme}">
<header><strong>gCal PowerTasks</strong>{switch()}</header>
<ul class="lists">{rows}</ul>
<div class="note"><p>Moved 3 tasks to today at 00:10</p><button class="text">Undo</button></div>
<div class="note"><p>8 older than 30 days stayed</p><button class="text">Review</button></div>
<footer><span><u></u>70 tasks coloured on this page</span><button class="text">Settings</button></footer></div>'''


def setting(title, hint, control):
    return f'<div class="row"><div><b>{title}</b><small>{hint}</small></div>{control}</div>'


def settings():
    table = "".join(
        f'<tr><td><i style="background:{c}"></i></td><td>{n}</td><td>{switch()}</td><td>{switch(n != "Hobbies")}</td></tr>' for n, c, _ in LISTS
    )
    return f'''<div class="win page dark">
<nav><strong>PowerTasks</strong><a class="cur">Lists</a><a>Look</a><a>Moving</a><a>Shortcuts</a><a>Backup</a></nav>
<main>
<h2>Lists</h2>
<table><tr><th>Colour</th><th>List</th><th>Show</th><th>Move unfinished</th></tr>{table}</table>
<h2>Look</h2>
{setting("Task style", "How a coloured task is drawn", '<span class="seg"><s class="cur">Solid</s><s>Faded</s><s>Outline</s></span>')}
{setting("Fade finished tasks", "Keeps done and open tasks easy to tell apart", switch())}
{setting("Deadline warning", "Marks tasks whose deadline has passed", switch())}
{setting("Show the first planned day", "Adds “since Tue” to moved tasks", switch())}
{setting("Colour single tasks", "Pick a colour from a task’s details", switch())}
<h2>Moving</h2>
{setting("Move unfinished tasks every night", "A Google script, so it works with the PC off", switch())}
{setting("Oldest task to move", "Older ones stay where they are", '<span class="field">30 days</span>')}
{setting("Tasks with a set time", "Waiting on research", '<span class="field">Not decided</span>')}
<h2>Shortcuts and backup</h2>
{setting("Colours on or off", "", '<span class="field">Alt + Shift + C</span>')}
{setting("Move now", "", '<span class="field">Alt + Shift + M</span>')}
{setting("Your settings", "", '<span><button class="tonal">Export</button> <button class="tonal">Import</button></span>')}
</main></div>'''


CSS = '''
*{box-sizing:border-box;margin:0;padding:0}
body{font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.cap{margin:0 0 8px;font-weight:500}
.pair{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:24px}
.pair>div{flex:1 1 300px;max-width:356px}
.win{border-radius:16px;background:var(--bg);color:var(--fg);border:1px solid var(--line)}
.dark{--bg:#1e1f20;--sub:#282a2c;--fg:#e3e3e3;--dim:#a8abaf;--line:#3c4043;--acc:#a8c7fa;--on:#062e6f;--tonal:#004a77;--tfg:#c2e7ff}
.light{--bg:#fff;--sub:#f0f4f9;--fg:#1f1f1f;--dim:#5f6368;--line:#dadce0;--acc:#0b57d0;--on:#fff;--tonal:#c2e7ff;--tfg:#001d35}
.popup header,.popup footer,.note,.lists li{display:flex;align-items:center;gap:10px}
.popup header{justify-content:space-between;padding:14px 16px;font-size:16px}
ul{list-style:none}
.lists li{padding:8px 16px}
.lists b{font-weight:500;flex:1}
.lists span,small,footer,th{color:var(--dim);font-size:12px}
i{display:inline-block;width:16px;height:16px;border-radius:50%;flex:none}
em{color:var(--dim);display:flex}
.note{justify-content:space-between;margin:8px 12px 0;padding:8px 8px 8px 12px;background:var(--sub);border-radius:12px}
.popup footer{justify-content:space-between;padding:12px 8px 12px 16px;margin-top:8px}
footer u{display:inline-block;width:8px;height:8px;border-radius:50%;background:#34a853;margin-right:8px}
button{font:500 14px/20px inherit;font-family:inherit;border:0;border-radius:20px;padding:6px 12px;cursor:pointer;background:none;color:var(--acc)}
.tonal{background:var(--tonal);color:var(--tfg)}
.sw{width:36px;height:20px;border-radius:10px;background:var(--line);position:relative;flex:none;display:inline-block;vertical-align:middle}
.sw::after{content:"";position:absolute;width:12px;height:12px;border-radius:50%;background:var(--dim);top:4px;left:4px}
.sw.on{background:var(--acc)}
.sw.on::after{width:16px;height:16px;top:2px;left:18px;background:var(--on)}
.page{display:flex;overflow:hidden}
nav{width:128px;flex:none;padding:16px 8px;display:flex;flex-direction:column;gap:4px}
nav strong{padding:0 12px 12px;font-size:16px}
nav a{padding:8px 12px;border-radius:20px}
nav a.cur{background:var(--tonal);color:var(--tfg)}
main{flex:1;min-width:0;padding:16px;border-left:1px solid var(--line)}
h2{font-size:16px;font-weight:500;margin:20px 0 8px}
h2:first-child{margin-top:0}
table{width:100%;border-collapse:collapse}
th{text-align:left;font-weight:400;padding:4px 0}
td{padding:6px 0;border-top:1px solid var(--line)}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-top:1px solid var(--line)}
.row b{font-weight:400;display:block}
.seg{display:flex;border:1px solid var(--line);border-radius:20px;overflow:hidden;flex:none}
s{text-decoration:none;padding:4px 10px;font-size:13px}
s.cur{background:var(--tonal);color:var(--tfg)}
.field{background:var(--sub);border-radius:8px;padding:6px 10px;white-space:nowrap}
@media(max-width:560px){nav{display:none}main{border:0}}
'''

html = f'''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{CSS}</style>
<p class="cap">Toolbar menu, dark and light</p><div class="pair"><div>{popup("dark")}</div><div>{popup("light")}</div></div>
<p class="cap">Settings page</p>{settings()}'''

import pathlib
pathlib.Path(__file__).with_name("screens.html").write_text(html)
