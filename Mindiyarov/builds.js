
const SITE = {
  // Sampled from the NieR menu. ink = text, dark bars, render panels | mid = hovered bars
  // muted = idle tabs | paper = page | panel = lighter info panels.
  // reshade.py shades renders along mid -> muted -> paper -> panel.
  palette: { ink: "#4e4b42", mid: "#676458", muted: "#b1ab93", paper: "#c9c5ab", panel: "#d7d1b3" },
  sizes: [1024, 512, 256]   // widths reshade.py writes; the site loads the smallest that looks sharp
};

const BUILDS = [
  {
    slug: "first-guitar",
    name: "Hands on try at building guitars",
    type: "guitar",              
    date: "2024-02",
    blurb: "Several iterations headless design that I actually managed to build",
    spec: { body: "Pallet wood & aspen", scale: "25.5", pickups: "Cheap Invader clone humbuckers", finish: "Oil & wax" },
    // src: { github: "https://github.com/your-name/repo", cad: "assets/first-guitar.step" }
  },
  {
    slug: "50percent",
    name: "50",
    type: "keyboard",
    date: "2022-02",
    blurb: "First handwired after failing to make a pcb at home - got a printer",
    spec: { layout: "custom 50%", switches: "Akko v1 lavender purple", case: "3d printed PETG", pcb: "hadwired" },
    // src: { github: "https://github.com/your-name/repo", cad: "assets/first-keyboard.step" }
  },

  {
    slug: "deck",
    name: "Zenit V0",
    type: "keyboard",
    date: "2022-04",
    blurb: "The first design in a series for making a split keyboard with a USSR plug cable and a single controller.",
    spec: { layout: "Modified Kyria",  case: "3d printed PETG", pcb: "hadwired" },
    // src: { github: "https://github.com/your-name/repo", cad: "assets/first-keyboard.step" }
  },
  {
    slug: "zenit_2",
    name: "Zenit V1",
    type: "keyboard",
    date: "2022-08",
    blurb: "The second design in a series for making a split keyboard with a USSR plug cable and a single controller.",
    description: `Two piece angled case design with a screen mount`,
    spec: { layout: "Modified Lily58",  case: "3d printed PETG", pcb: "hadwired" },
    
  },
  {
    slug: "zenit_50",
    name: "Zenit",
    type: "keyboard",
    date: "2023-02",
    blurb: "The final design of a split keyboard with a USSR plug cable and a single controller.",
    description: `This one was actually printed and assembled
    Bottom cover step file was lost`,
    spec: { layout: "Modified Corne", switches: "Akko v1 lavender purple",  case: "3d printed PETG", pcb: "hadwired" },
  },
  {
    slug: "kierre",
    name: "Kierre",
    type: "keyboard",
    date: "2025-06",
    blurb: "An attempt to 3d printed pcb",
    description: `The idea was to inlay copper wire in 3d printed board with slots - didn't turn out to be manageble`,
    spec: { layout: "Modified Corne",  case: "3d printed PETG", pcb: "3d printed" },
  },
  {
    slug: "nocturne",
    name: "Nocturne36",
    type: "keyboard",
    date: "2026-08",
    blurb: "My first actual pcb design manufactured in proper way",
    description: `Wireless split with ZMK software featuring two oled displays and rotary encoder`,
    spec: { layout: "Sligtly modified Ferris Sweep Pro",  case: "Wood", pcb: "Printed" },
    src: { github: "https://github.com/Kirunx/zmk-config"}
  },
  {
    slug: "jhg",
    name: "JHG",
    type: "guitar",
    date: "2025-04",
    blurb: "Jazz headless guitar",
    description: `Several iterations after the first build
    Was intended to have custom bridge made after the Riviera RT6 design and 3 pickup configuration with aluminum recessed pickguard`,
    spec: { scale: "25.5", pickups: "Tele bridge, Strat middle, P90 neck"},
  },
  {
    slug: "yhg",
    name: "YHG",
    type: "guitar",
    date: "2026-12",
    blurb: "Modern headless",
    description: `Next iteration with more straightforward design and configutarion, easier to build`,
    spec: { scale: "25.5", pickups: "Tele bridge and two singles", wiring: "ICHI10 based with push-push pot ", neck: "Sawed-off maple neck"},
  },
 ];
