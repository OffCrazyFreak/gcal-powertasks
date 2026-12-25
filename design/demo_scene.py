"""What happens in the README picture, in seconds from the start. Made-up tasks only."""
from demo_sheet import HEIGHT, WIDTH

INK, PLAIN = "#0b0f18", "#7fb0ff"
WORK, STUDY, HOME, HOBBY = "#4fd08a", "#ff8a5f", "#c79bff", "#ffd04f"
# The colours of extension/shared/priority.js, lowest first.
LEVELS = ("#0969da", "#1a7f37", "#bf8700", "#d1242f")
COLUMNS = (24, 182, 340, 498)
TOP, ROW, CHIP, NARROW, WIDE = 118, 40, 34, 150, 278
TODAY = 3
BIG, TASK = 'class="big"', 'class="task"'
MOVE, PRIORITIES, PAGE, ADD, END = 2.1, 3.3, 4.4, 6.1, 8.4

# Title, colour, column and row at the start, row in today's column, priority and days late.
# Today's own come first, so the others land over them.
TASKS = (
    ("Groceries", HOME, TODAY, 1, 1, 2, 0),
    ("Sort photos", HOBBY, TODAY, 3, 3, 0, 0),
    ("Water plants", HOME, 0, 1, 5, 1, 0),
    ("Review draft", WORK, 1, 0, 2, 2, 0),
    ("Play guitar", HOBBY, 1, 4, 6, 0, 0),
    ("Submit essay", STUDY, 2, 2, 0, 3, 3),
    ("Call supplier", WORK, 2, 5, 4, 1, 1),
)
CAPTIONS = (
    ("Google Calendar, coloured by list", 0.05, MOVE - 0.2),
    ("Unfinished? Moved to today", MOVE, PRIORITIES - 0.2),
    ("Priorities and late flags", PRIORITIES, PAGE - 0.1),
    ("Add tasks from any page", PAGE + 0.1, ADD + 0.6),
    ("powertasks.app", ADD + 0.8, END),
)
LOGO = (
    ("#4285f4", 18, "M76.94 15.7A50 50 0 0 1 112.3 51.06"), ("#34a853", 18, "M112.3 76.94A50 50 0 0 1 76.94 112.3"),
    ("#fbbc04", 18, "M51.06 112.3A50 50 0 0 1 15.7 76.94"), ("#ea4335", 18, "M15.7 51.06A50 50 0 0 1 51.06 15.7"),
    ("#4285f4", 16, "M40 66 57 83 89 47"),
)


def at(x, y, scale=1):
    return f"transform:translate({x}px,{y}px)" + (f" scale({scale})" if scale != 1 else "")


def spot(column, row):
    return COLUMNS[column], TOP + row * ROW


def text(x, y, words, fill, extra=""):
    return f'<text x="{x}" y="{y}" fill="{fill}" {extra}>{words}</text>'


def pop(sheet, start, x, y, body):
    motion = sheet.animate((0, at(x, y, 0)), (start, at(x, y, 0)), (start + 0.22, at(x, y, 1.15)), (start + 0.36, at(x, y)), (END + 0.21, at(x, y)), (END + 0.22, at(x, y, 0)))

    return f'<g class="{motion}">{body}</g>'


def bars(rank):
    drawn = "".join(f'<rect x="{-13 + index * 7}" y="{8 - height}" width="5" height="{height}" rx="1" fill="{LEVELS[rank] if index <= rank else "#c9cfda"}"/>' for index, height in enumerate((5, 9, 13, 17)))

    return f'<rect x="-20" y="-13" width="40" height="26" rx="5" fill="#fff"/>{drawn}'


def flag(days):
    return f'<rect x="-24" y="-13" width="48" height="26" rx="6" fill="#b3261e"/><circle cx="-11" r="5.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="-11" r="1.6" fill="#fff"/>{text(0, 6, f"{days}d", "#fff")}'


def body_of(sheet, colour, grown=None):
    whole = f'<rect width="{WIDE}" height="{CHIP}" rx="7" fill="{colour}"/>'

    if not grown:
        return whole

    # Two shapes slide apart, because a stretched one would lose its round corners; the whole one takes over at the end.
    half = f'<rect width="{NARROW}" height="{CHIP}" rx="7" fill="{colour}"/>'
    begin, end, reset = grown
    slide = sheet.animate((begin, at(0, 0)), (end, at(WIDE - NARROW, 0)), (reset, at(WIDE - NARROW, 0)), (reset + 0.01, at(0, 0)))
    halves = sheet.animate((end, "opacity:1"), (end + 0.01, "opacity:0"), (reset, "opacity:0"), (reset + 0.01, "opacity:1"))
    joined = sheet.animate((end, "opacity:0"), (end + 0.01, "opacity:1"), (reset, "opacity:1"), (reset + 0.01, "opacity:0"))

    return f'<g class="{halves}">{half}<g class="{slide}">{half}</g></g><g class="{joined}">{whole}</g>'


def task(sheet, index):
    title, colour, column, row, last_row, rank, days = TASKS[index]
    start, end = spot(column, row), spot(TODAY, last_row)
    recolour = 0.2 + column * 0.18 + row * 0.07
    leave = MOVE + 0.1 + last_row * 0.07
    reset = END + 0.22
    grown = None
    travel = ""

    if column != TODAY:
        travel = sheet.animate((leave, at(*start)), (leave + 0.6, at(*end)), (reset, at(*end)), (reset + 0.01, at(*start)))
        grown = leave + 0.2, leave + 0.6, reset
    ripple = sheet.animate((recolour, "transform:scale(0)"), (recolour + 0.6, "transform:scale(1)"), (reset, "transform:scale(1)"), (reset + 0.01, "transform:scale(0)"))
    coloured = sheet.animate((recolour + 0.6, "opacity:0"), (recolour + 0.61, "opacity:1"), (reset, "opacity:1"), (reset + 0.01, "opacity:0"))
    loop = sheet.animate((END, "opacity:1"), (END + 0.2, "opacity:0"), (END + 0.25, "opacity:0"), (END + 0.5, "opacity:1"))
    clip = "narrow" if grown else "wide"
    marks = pop(sheet, PRIORITIES + last_row * 0.1, WIDE - 26, CHIP / 2, bars(rank))

    if days:
        marks += pop(sheet, PRIORITIES + 0.5 + last_row * 0.1, WIDE - 76, CHIP / 2, flag(days))

    return (
        f'<g class="{loop}"><g class="{travel}" transform="translate{end}">{body_of(sheet, PLAIN, grown)}'
        f'<g clip-path="url(#{clip})"><circle class="{ripple}" r="290" fill="{colour}"/></g>'
        f'<g class="{coloured}">{body_of(sheet, colour, grown)}</g>'
        f'<circle cx="17" cy="17" r="6" fill="none" stroke="{INK}" stroke-width="2"/>{text(30, 23, title, INK, TASK)}{marks}</g></g>'
    )


def calendar(theme):
    # The first three stop above the caption.
    drawn = "".join(f'<path d="M{x - 5} 112V{432 if x == COLUMNS[TODAY] else 388}" stroke="{theme["line"]}"/>' for x in COLUMNS)

    for x, day, number in zip(COLUMNS, ("Mon", "Tue", "Wed"), (21, 22, 23)):
        drawn += text(x + 2, 101, f"{day} {number}", theme["dim"])
    x = COLUMNS[TODAY]

    return drawn + text(x + 2, 101, "Thu", theme["today"]) + f'<circle cx="{x + 52}" cy="95" r="15" fill="{PLAIN}"/>' + text(x + 52, 101, 24, INK, 'text-anchor="middle"')


def header(sheet, theme):
    arcs = "".join(f'<path d="{path}" stroke="{colour}" stroke-width="{width}"/>' for colour, width, path in LOGO)
    seen = sheet.animate((MOVE + 0.3, "opacity:1"), (MOVE + 0.6, "opacity:0"), (END + 0.25, "opacity:0"), (END + 0.5, "opacity:1"))
    pressed = sheet.animate((MOVE - 0.08, at(690, 43)), (MOVE, at(690, 43, 0.93)), (MOVE + 0.12, at(690, 43)))

    return (
        f'<g transform="translate(20 16) scale(.4)" fill="none" stroke-linecap="round" stroke-linejoin="round">{arcs}</g>'
        + text(84, 53, "PowerTasks", theme["text"], 'class="big" style="font-size:34px"')
        + f'<g class="{seen}"><g class="{pressed}"><rect x="-86" y="-21" width="172" height="42" rx="21" fill="{PLAIN}"/>{text(0, 6, "Move 5 to today", INK, """text-anchor="middle" """)}</g></g>'
    )


def web_page(sheet, theme):
    shown = sheet.animate((PAGE, "opacity:0;" + at(24, 134)), (PAGE + 0.3, "opacity:1;" + at(24, 118)), (END, "opacity:1;" + at(24, 118)), (END + 0.3, "opacity:0;" + at(24, 118)))
    picked = sheet.animate((PAGE + 0.55, "transform:scaleX(0)"), (PAGE + 0.85, "transform:scaleX(1)"), (END + 0.31, "transform:scaleX(1)"), (END + 0.32, "transform:scaleX(0)"))
    dots = "".join(f'<circle cx="{18 + index * 15}" cy="17" r="4.5" fill="{theme["line"]}"/>' for index in range(3))
    view = '<g clip-path="url(#view)"><path d="M250 34H440V256H250z" fill="#8fc7f2"/><circle cx="392" cy="84" r="20" fill="#ffd04f"/><path d="M250 180l70-66 50 48 34-30 50 46v90H250z" fill="#4f9d78"/><path d="M250 206q90-26 190 0v60H250z" fill="#2f7357"/><path d="M300 232l42-62 42 62z" fill="#ff8a5f"/><path d="M328 232l14-34 14 34z" fill="#0b0f18"/></g>'

    return (
        f'<g class="{shown}"><rect width="440" height="256" rx="12" fill="{theme["panel"]}" stroke="{theme["line"]}"/>{dots}<path d="M0 34H440" stroke="{theme["line"]}"/>{view}'
        + text(20, 82, "Lakeside", theme["text"], 'class="big" style="font-size:24px"')
        + f'<g transform="translate(16 100)"><rect class="{picked}" width="158" height="28" rx="4" fill="{theme["picked"]}"/></g>'
        + text(20, 120, "Book the campsite", theme["text"])
        + text(20, 152, "before the summer.", theme["dim"])
        + "</g>"
    )


def right_click(sheet, theme):
    shown = sheet.show(5.35, ADD + 0.05, 0.12)
    pointed = sheet.show(5.78, ADD + 0.05, 0.08)

    return (
        f'<g class="{shown}"><g transform="translate(130 238)"><rect width="216" height="84" rx="9" fill="{theme["panel"]}" stroke="{theme["dim"]}"/>'
        f'<rect class="{pointed}" x="5" y="43" width="206" height="36" rx="6" fill="{theme["picked"]}"/>{text(18, 29, "Copy", theme["dim"])}{text(18, 67, "Add to Google Tasks", theme["text"])}</g></g>'
    )


def new_task(sheet):
    start, end = (130, 280), spot(TODAY, 7)
    travel = sheet.animate((ADD, "opacity:0;" + at(*start, 0.7)), (ADD + 0.15, "opacity:1;" + at(*start, 0.9)), (ADD + 0.7, "opacity:1;" + at(*end)), (END, "opacity:1;" + at(*end)), (END + 0.3, "opacity:0;" + at(*end)))

    return f'<g class="{travel}">{body_of(sheet, HOME)}<circle cx="17" cy="17" r="6" fill="none" stroke="{INK}" stroke-width="2"/>{text(30, 23, "Book the campsite", INK, TASK)}</g>'


def pointer(sheet):
    path = (
        (0.8, at(560, 300)), (MOVE - 0.15, at(700, 46)), (MOVE - 0.06, at(700, 46)), (MOVE, at(700, 46, 0.8)), (MOVE + 0.12, at(700, 46)), (2.7, at(700, 46)),
        (2.8, at(400, 400)), (PAGE + 0.1, at(400, 400)), (PAGE + 0.75, at(130, 236)), (5.25, at(130, 236)), (5.33, at(130, 236, 0.8)), (5.45, at(130, 236)),
        (5.9, at(250, 302)), (ADD - 0.08, at(250, 302)), (ADD, at(250, 302, 0.8)), (ADD + 0.12, at(250, 302)),
    )
    seen = ((0.8, "opacity:0"), (1, "opacity:1"), (2.4, "opacity:1"), (2.65, "opacity:0"), (PAGE + 0.1, "opacity:0"), (PAGE + 0.3, "opacity:1"), (ADD + 0.3, "opacity:1"), (ADD + 0.5, "opacity:0"))

    return f'<g class="{sheet.animate(*seen)}"><g class="{sheet.animate(*path)}"><path d="M0 0l22 16.5-9.4 1.2 5 9.6-4.6 2-5-10.4L0 26z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></g></g>'


def scene(sheet, theme):
    shapes = f'<clipPath id="narrow"><rect width="{NARROW}" height="{CHIP}" rx="7"/></clipPath><clipPath id="wide"><rect width="{WIDE}" height="{CHIP}" rx="7"/></clipPath><clipPath id="view"><path d="M250 35H439V243a12 12 0 0 1-12 12H250z"/></clipPath>'
    card = f'<rect x=".5" y=".5" width="{WIDTH - 1}" height="{HEIGHT - 1}" rx="16" fill="{theme["page"]}" stroke="{theme["edge"]}"/>'
    captions = "".join(f'<g class="{sheet.show(start, end)}">{text(24, 424, words, theme["text"], BIG)}</g>' for words, start, end in CAPTIONS)
    tasks = "".join(task(sheet, index) for index in range(len(TASKS)))

    return f"<defs>{shapes}</defs>{card}{calendar(theme)}{header(sheet, theme)}{captions}{web_page(sheet, theme)}{tasks}{right_click(sheet, theme)}{new_task(sheet)}{pointer(sheet)}"
