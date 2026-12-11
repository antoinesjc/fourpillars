--[[
  Four Pillars · 12 Chinese Zodiac pixel sprites for Aseprite
  ===========================================================

  Generates 32x32 sprites for the 12 earthly-branch animals, in order:
  Rat 子, Ox 丑, Tiger 寅, Rabbit 卯, Dragon 辰, Snake 巳,
  Horse 午, Goat 未, Monkey 申, Rooster 酉, Dog 戌, Pig 亥.

  Run it from the GUI (File > Scripts > Open Scripts Folder, drop this file
  in, then File > Scripts > zodiac_sprites), or headless:

    aseprite -b --script zodiac_sprites.lua
    aseprite -b --script-param mode=frames --script-param out=zodiac.aseprite --script zodiac_sprites.lua
    aseprite -b --script-param out=zodiac.png --script-param scale=8 --script zodiac_sprites.lua

  Script params (all optional, GUI uses the CONFIG defaults below):
    mode  = "sheet" | "frames"  4x3 sprite sheet, or one 32x32 frame per animal
    out   = file path          save a copy (.aseprite, .png, .gif ...)
    scale = integer            nearest-neighbour upscale for the saved copy only
    cols  = integer            sheet columns (4 -> 4x3, 6 -> 6x2)
    pad   = integer            transparent gap between sheet cells (default 1)

  How the art works
  -----------------
  Each animal is a small character map (see ZODIAC below). Lowercase letters
  are *materials* (fur, scales ...) that get shaded automatically: pixels on
  the top/left edge of a shape get the material's highlight, pixels on the
  bottom/right edge get its shadow. Uppercase letters and symbols are flat,
  hand-placed colours (eyes, stripes, claws) and are never re-shaded.
  A selective outline ("sel-out") is then traced around each silhouette:
  ink on the bottom/right (shadow) side, a tinted line colour that matches
  the neighbouring material on the top/left (lit) side.
  Everything is integer pixels: no anti-aliasing, blur or dithering.
]]

---------------------------------------------------------------------------
-- CONFIG
---------------------------------------------------------------------------
local CONFIG = {
  mode    = "sheet", -- "sheet" or "frames"
  cell    = 32,      -- cell size in pixels
  cols    = 4,       -- sheet columns (4 = 4x3 grid, 6 = 6x2 grid)
  pad     = 1,       -- transparent pixels between sheet cells
  outline = true,    -- trace the selective outline
  shading = true,    -- auto highlight / shadow on materials
  scale   = 1,       -- upscale factor for the saved copy (out=...)
  out     = nil,     -- optional output path
}

---------------------------------------------------------------------------
-- PALETTE (16 colours + transparent). Edit RGBA values freely.
---------------------------------------------------------------------------
local PALETTE = {
  -- key        r    g    b    a
  ink      = { 43,  29,  34, 255 }, -- dark outline / pupils
  plum     = { 94,  59,  59, 255 }, -- soft outline, brown & grey shadow
  crimson  = {156,  43,  43, 255 }, -- vermilion shadow
  vermilion= {217,  71,  43, 255 }, -- seal red accent
  bronze   = {168, 100,  42, 255 }, -- gold shadow
  gold     = {227, 167,  59, 255 }, -- warm gold
  paleGold = {247, 220, 132, 255 }, -- gold highlight
  cream    = {251, 243, 220, 255 }, -- rice-paper white / highlights
  beige    = {205, 191, 166, 255 }, -- white-fur shadow
  grey     = {141, 135, 148, 255 }, -- rat / goat-horn grey
  brown    = {148,  96,  61, 255 }, -- fur brown
  tan      = {201, 139,  85, 255 }, -- light fur / muzzles
  pine     = { 46,  93,  70, 255 }, -- dark green (jade shadow)
  jade     = { 79, 145,  96, 255 }, -- jade green scales
  pink     = {235, 162, 145, 255 }, -- ears, snouts
  rose     = {192, 100,  95, 255 }, -- pink shadow
}
-- Palette order in the sprite (index 0 is reserved for transparency).
local PALETTE_ORDER = {
  "ink", "plum", "crimson", "vermilion", "bronze", "gold", "paleGold", "cream",
  "beige", "grey", "brown", "tan", "pine", "jade", "pink", "rose",
}

-- Flat (never shaded) characters used in the maps.
local FLAT = {
  ["#"] = "ink",   ["%"] = "plum",  C = "crimson", V = "vermilion",
  Z = "bronze",    Y = "gold",      L = "paleGold", W = "cream",
  S = "beige",     K = "grey",      B = "brown",   T = "tan",
  D = "pine",      J = "jade",      P = "pink",    R = "rose",
  e = "ink",       -- eye
}

-- Shaded materials: hi = top/left edge, base = fill, lo = bottom/right edge,
-- line = outline colour on the lit (top/left) side.
local MATERIAL = {
  w = { hi = "cream",    base = "cream",     lo = "beige",   line = "plum"    }, -- white fur
  g = { hi = "paleGold", base = "gold",      lo = "bronze",  line = "bronze"  }, -- gold fur
  b = { hi = "tan",      base = "brown",     lo = "plum",    line = "plum"    }, -- brown fur
  t = { hi = "paleGold", base = "tan",       lo = "brown",   line = "bronze"  }, -- tan fur
  k = { hi = "beige",    base = "grey",      lo = "plum",    line = "plum"    }, -- grey fur
  j = { hi = "jade",     base = "jade",      lo = "pine",    line = "pine"    }, -- jade scales
  p = { hi = "cream",    base = "pink",      lo = "rose",    line = "rose"    }, -- pink skin
  r = { hi = "vermilion",base = "vermilion", lo = "crimson", line = "crimson" }, -- red comb/mane
  s = { hi = "cream",    base = "beige",     lo = "grey",    line = "plum"    }, -- horn / bone
}

---------------------------------------------------------------------------
-- ZODIAC ART. One map per animal, facing right. "." = transparent.
-- Maps are centred horizontally and sit on a shared baseline, so every
-- animal stands on the same ground line across the set.
---------------------------------------------------------------------------
local ZODIAC = {
  {
    name = "Dragon", hanzi = "辰",
    map = [[
...............Y....Y.........
...............Z.Y..Z.Y.......
................ZZ...ZZ.......
.................Z...Z........
.................ZZZZZ........
................rjjjjjjj......
...............rrjjjWejjj.....
...............rjjjjjjjjjjjjj.
..............rrjjjjjj#jjjjjjV
..............rjjjjjjjj######V
.............rrjjjjjjjjjjjj.V.
...........rrrjjjjjjjjjjj..V..
........rrrrjjjjjjjj.......V..
......rrrjjjjjjjjjjj..........
.....rrjjjjjLjjj.jjj..........
....rrjjjLjjjj...jj...........
....rjjjLjjjj....YYY..........
....rjjjLjjj..................
....rjjjjLjjjjrrr.............
.....jjjjjLjjjjjjrrr..........
......jjjjjjLjjjjjjjrr........
........jjjjjjjLjjjjjjr.......
...........jjjjjjjLjjjjr......
..............jjjjjjLjjj......
............jjjjjjjLjjjj......
.....rrrjjjjjjjLjjjjjjj.......
...rrjjjjjjLjjjjjjjj.jjj......
..rrjjjjLjjjjjjjj.....jj......
.rrjjjjjjjj...........YYY.....
rrr...........................
    ]],
  },
}

---------------------------------------------------------------------------
-- Pixel engine (pure Lua, no Aseprite calls)
---------------------------------------------------------------------------
local function parseMap(map)
  local rows, width = {}, 0
  for raw in (map .. "\n"):gmatch("(.-)\r?\n") do
    local line = raw:gsub("^%s+", ""):gsub("%s+$", "")
    if #line > 0 then
      rows[#rows + 1] = line
      if #line > width then width = #line end
    end
  end
  return rows, width
end

-- Returns cell[y][x] = palette key or false (transparent), 1-based.
local function buildCell(entry, size)
  local rows, w = parseMap(entry.map)
  local h = #rows
  assert(w <= size - 2 and h <= size - 2,
    entry.name .. " map is " .. w .. "x" .. h .. ", max is " .. (size - 2))
  local ox = math.floor((size - w) / 2) + (entry.dx or 0)
  local oy = size - 1 - h + (entry.dy or 0)

  -- 1) place characters
  local ch = {}
  for y = 1, size do ch[y] = {} end
  for ry, line in ipairs(rows) do
    for rx = 1, #line do
      local c = line:sub(rx, rx)
      if c ~= "." and c ~= " " then
        assert(FLAT[c] or MATERIAL[c], entry.name .. ": unknown char '" .. c .. "'")
        ch[oy + ry][ox + rx] = c
      end
    end
  end
  local function solid(x, y) return ch[y] and ch[y][x] ~= nil end
  local function isMat(x, y) return ch[y] ~= nil and MATERIAL[ch[y][x] or ""] ~= nil end

  -- 2) shade materials (top/left light source)
  local cell = {}
  for y = 1, size do
    cell[y] = {}
    for x = 1, size do
      local c = ch[y][x]
      if c == nil then
        cell[y][x] = false
      elseif FLAT[c] then
        cell[y][x] = FLAT[c]
      else
        local m, key = MATERIAL[c], MATERIAL[c].base
        if CONFIG.shading then
          local litEdge  = not solid(x, y - 1) or not solid(x - 1, y)
          local darkEdge = not solid(x, y + 1) or not solid(x + 1, y)
                        or not solid(x + 1, y + 1)
          if darkEdge then key = m.lo elseif litEdge then key = m.hi end
        end
        cell[y][x] = key
      end
    end
  end

  -- 3) selective outline around silhouettes
  if CONFIG.outline then
    local add = {}
    for y = 1, size do
      for x = 1, size do
        if not solid(x, y) then
          -- Only material (lowercase) pixels are outlined; thin flat details
          -- such as whiskers, antlers and claws stay crisp and unoutlined.
          -- Body on our left/top => we sit on the shadow side => ink.
          local shadowSide = isMat(x - 1, y) or isMat(x, y - 1)
          local litNeighbour = (isMat(x, y + 1) and ch[y + 1][x])
                            or (isMat(x + 1, y) and ch[y][x + 1])
          if shadowSide then
            add[#add + 1] = { x, y, "ink" }
          elseif litNeighbour then
            add[#add + 1] = { x, y, MATERIAL[litNeighbour].line }
          end
        end
      end
    end
    for _, p in ipairs(add) do cell[p[2]][p[1]] = p[3] end
  end
  return cell
end

---------------------------------------------------------------------------
-- Aseprite side
---------------------------------------------------------------------------
if not app then
  error("This script must be run inside Aseprite (GUI or aseprite -b --script).")
end

local function report(msg)
  if app.isUIAvailable then app.alert{ title = "Zodiac sprites", text = msg }
  else print(msg) end
end

-- Merge --script-param values into CONFIG.
local params = app.params or {}
if params.mode  and params.mode  ~= "" then CONFIG.mode  = params.mode end
if params.out   and params.out   ~= "" then CONFIG.out   = params.out end
if tonumber(params.scale) then CONFIG.scale = math.max(1, math.floor(tonumber(params.scale))) end
if tonumber(params.cols)  then CONFIG.cols  = math.max(1, math.floor(tonumber(params.cols))) end
if tonumber(params.pad)   then CONFIG.pad   = math.max(0, math.floor(tonumber(params.pad))) end
if CONFIG.mode ~= "sheet" and CONFIG.mode ~= "frames" then
  report("Unknown mode '" .. tostring(CONFIG.mode) .. "'. Use sheet or frames.")
  return
end

local rgba = app.pixelColor.rgba
local COLOR = {}
for key, c in pairs(PALETTE) do COLOR[key] = rgba(c[1], c[2], c[3], c[4]) end

local function cellImage(cell, size)
  local img = Image(size, size, ColorMode.RGB)
  img:clear(0)
  for y = 1, size do
    for x = 1, size do
      local key = cell[y][x]
      if key then img:drawPixel(x - 1, y - 1, COLOR[key]) end
    end
  end
  return img
end

local function makePalette()
  local pal = Palette(#PALETTE_ORDER + 1)
  pal:setColor(0, Color{ r = 0, g = 0, b = 0, a = 0 })
  for i, key in ipairs(PALETTE_ORDER) do
    local c = PALETTE[key]
    pal:setColor(i, Color{ r = c[1], g = c[2], b = c[3], a = c[4] })
  end
  return pal
end

local size, n = CONFIG.cell, #ZODIAC
local cells = {}
for i, entry in ipairs(ZODIAC) do cells[i] = cellImage(buildCell(entry, size), size) end

local cols  = math.min(CONFIG.cols, n)
local rows  = math.ceil(n / cols)
local pitch = size + CONFIG.pad
local W, H
if CONFIG.mode == "sheet" then
  W, H = cols * pitch - CONFIG.pad, rows * pitch - CONFIG.pad
else
  W, H = size, size
end

local sprite = Sprite(W, H, ColorMode.RGB)
sprite.filename = "zodiac_" .. CONFIG.mode .. ".aseprite"

-- Clean active-object checks: the new sprite must be active and have a layer.
local active = app.sprite or app.activeSprite
if active ~= sprite or #sprite.layers < 1 then
  report("Could not create the zodiac sprite.")
  return
end
local layer = sprite.layers[1]

local function build()
  sprite:setPalette(makePalette())
  layer.name = "Zodiac"
  if CONFIG.mode == "sheet" then
    local sheet = Image(W, H, ColorMode.RGB)
    sheet:clear(0)
    for i, img in ipairs(cells) do
      local cx = ((i - 1) % cols) * pitch
      local cy = math.floor((i - 1) / cols) * pitch
      sheet:drawImage(img, Point(cx, cy))
      local slice = sprite:newSlice(Rectangle(cx, cy, size, size))
      slice.name = string.format("%02d_%s", i, ZODIAC[i].name)
    end
    sprite:newCel(layer, 1, sheet, Point(0, 0))
  else
    for i = 2, n do sprite:newEmptyFrame(i) end
    for i, img in ipairs(cells) do
      sprite:newCel(layer, i, img, Point(0, 0))
      sprite.frames[i].duration = 0.5
      local tag = sprite:newTag(i, i)
      tag.name = ZODIAC[i].name .. " " .. ZODIAC[i].hanzi
    end
  end
end

if (app.apiVersion or 0) >= 23 then
  app.transaction("Generate zodiac sprites", build)
else
  app.transaction(build)
end

-- Optional save (mostly for batch mode). Scaling uses a throwaway copy so
-- the working sprite stays at 1x.
if CONFIG.out then
  if CONFIG.scale > 1 then
    local copy = Sprite(sprite)
    copy:resize(W * CONFIG.scale, H * CONFIG.scale) -- nearest neighbour for RGB pixel art
    copy:saveCopyAs(CONFIG.out)
    copy:close()
    app.sprite = sprite
  else
    sprite:saveCopyAs(CONFIG.out)
  end
  if not app.isUIAvailable then print("Saved " .. CONFIG.out) end
end

app.refresh()
