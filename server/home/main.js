import { Backdrop } from "./backdrop.js";
import { Carousel } from "./carousel.js";
import { addByRightClick } from "./scenes/add-by-right-click.js";
import { deadlines } from "./scenes/deadlines.js";
import { listColours } from "./scenes/list-colours.js";
import { moveToToday } from "./scenes/move-to-today.js";
import { priorities } from "./scenes/priorities.js";
import { search } from "./scenes/search.js";
import { sidePanel } from "./scenes/side-panel.js";
import { taskLooks } from "./scenes/task-looks.js";
import { setUpStoreButton } from "./store-button.js";

// Each scene starts where the one before it ends, so a new order needs new starting places.
const SCENES = [listColours, moveToToday, priorities, deadlines, search, addByRightClick, sidePanel, taskLooks];

setUpStoreButton();
new Carousel(SCENES, new Backdrop(document.getElementById("backdrop")));
