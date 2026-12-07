-- たぬの卓上時計: ミニモニターのつなぎ外しに合わせて、Mac 側を切り替える（docs/design-doc.md §13.3）。
--
-- つながったとき: (1) 仮想ディスプレイをつなぐ（設定したときだけ） (2) スリープと画面オフを止める
--                 (3) 時計をミニモニター上に全画面で開く
-- 外れたとき:     (1) 時計を閉じる (2) スリープ止めを解除 (3) 仮想ディスプレイを外す（設定したときだけ）
--
-- Mac の設定ファイルは書き換えない。Hammerspoon を止めるか、この読み込みを消せば元に戻る。
-- 使い方は mac/hammerspoon/README.md。

local M = {}

local log = hs.logger.new("tanu-clock", "info")

local defaults = {
  -- ミニモニターの画面名（システム設定のディスプレイに出る名前）
  screenName = "TYPE-C",
  -- 時計の index.html の絶対パス（npm run build:local で dist-local/index.html ができる）
  clockPath = nil,
  -- URL に足す指定（例 "tanu=https://...&theme=night"）。display=mini は常に付く
  query = "",
  -- ミニモニター用ウインドウの名前（display=mini で開いたときだけ時計がこの名前にする）。
  -- この名前のウインドウだけを動かす・閉じる。普通のタブで開いた時計は巻き込まない。
  windowTitle = "たぬの卓上時計（ミニモニター）",
  -- つないだ・外したときに画面に短く知らせる（実機での確認用）
  notify = false,
  browser = "Google Chrome",
  -- 仮想ディスプレイ（AI の作業用メイン画面）。つなぐ・外すコマンドを引数の配列で渡す。
  -- 例は README。nil なら何もしない。
  virtualDisplay = nil, -- { on = { "/path/to/cmd", "arg", ... }, off = { ... } }
  -- 画面の変化が落ち着くまで待つ秒数
  settleSeconds = 2,
}

local cfg = {}
local docked = false
local screenWatcher, cafWatcher, settleTimer

local function findMini()
  for _, s in ipairs(hs.screen.allScreens()) do
    if s:name() == cfg.screenName then return s end
  end
  return nil
end

local function findClockWindows()
  local found = {}
  local app = hs.application.get(cfg.browser)
  if not app then return found end
  for _, w in ipairs(app:allWindows()) do
    if w:title() == cfg.windowTitle then table.insert(found, w) end
  end
  return found
end

local function run(argv)
  if not argv or #argv == 0 then return end
  local cmd = argv[1]
  local args = {}
  for i = 2, #argv do args[#args + 1] = argv[i] end
  local task = hs.task.new(cmd, function(code, out, err)
    if code ~= 0 then log.w(cmd .. " が失敗: " .. tostring(code) .. " " .. tostring(err)) end
  end, args)
  if task then task:start() else log.w("起動できない: " .. cmd) end
end

local function clockUrl()
  -- 日本語などを含むパスでも開けるよう、パス部分だけ符号化する
  local path = cfg.clockPath:gsub("[^%w%-%._~/]", function(c)
    return string.format("%%%02X", string.byte(c))
  end)
  local extra = (cfg.query or ""):gsub("^%?", "")
  return "file://" .. path .. "?display=mini" .. (extra ~= "" and ("&" .. extra) or "")
end

local function placeOnMini(win, mini)
  if win:screen() ~= mini then win:moveToScreen(mini, false, true, 0) end
  if not win:isFullScreen() then win:setFullScreen(true) end
end

local function openClock(mini)
  local wins = findClockWindows()
  if #wins > 0 then
    placeOnMini(wins[1], mini)
    for i = 2, #wins do wins[i]:close() end -- 重複は閉じる
    return
  end
  -- アドレスバーの無いウインドウで開く
  run({ "/usr/bin/open", "-na", cfg.browser, "--args", "--app=" .. clockUrl() })
  -- 開くまで最大10秒待ってから配置する
  local checks = 0
  hs.timer.waitUntil(function()
    checks = checks + 1
    return #findClockWindows() > 0 or checks >= 20
  end, function()
    local w = findClockWindows()[1]
    local m = findMini()
    if w and m then
      placeOnMini(w, m)
    else
      log.w("時計のウインドウが開かなかった")
    end
  end, 0.5)
end

local function closeClock()
  for _, w in ipairs(findClockWindows()) do
    if w:isFullScreen() then w:setFullScreen(false) end
    w:close()
  end
end

local function setAwake(on)
  -- 置いている間だけ: 画面を消さない（＝画面ロックもかからない）、システムを寝かせない
  hs.caffeinate.set("displayIdle", on, true)
  hs.caffeinate.set("systemIdle", on, true)
end

local function notify(msg)
  log.i(msg)
  if cfg.notify then hs.alert.show("tanu-clock: " .. msg, 3) end
end

local function dock()
  notify("ミニモニターを検出。時計を開き、スリープを止めます")
  docked = true
  if cfg.virtualDisplay then run(cfg.virtualDisplay.on) end
  setAwake(true)
  -- 仮想ディスプレイの追加で画面が並び替わるのを待ってから開く
  hs.timer.doAfter(cfg.settleSeconds, function()
    local m = findMini()
    if m then openClock(m) end
  end)
end

local function undock()
  docked = false
  closeClock()
  setAwake(false)
  if cfg.virtualDisplay then run(cfg.virtualDisplay.off) end
  notify("ミニモニターが外れました。時計を閉じ、スリープ止めを解除しました")
end

local function reconcile()
  local mini = findMini()
  if mini and not docked then
    dock()
  elseif not mini and docked then
    undock()
  elseif mini and docked then
    -- つないだまま: 時計が消えていたら開き直す、別の画面に行っていたら戻す
    openClock(mini)
  end
end

local function scheduleReconcile()
  if settleTimer then settleTimer:stop() end
  settleTimer = hs.timer.doAfter(cfg.settleSeconds, reconcile)
end

function M.start(userConfig)
  for k, v in pairs(defaults) do cfg[k] = v end
  for k, v in pairs(userConfig or {}) do cfg[k] = v end
  if not cfg.clockPath then
    hs.alert.show("tanu-clock: clockPath を設定してください")
    return M
  end
  screenWatcher = hs.screen.watcher.new(scheduleReconcile):start()
  cafWatcher = hs.caffeinate.watcher.new(function(event)
    if event == hs.caffeinate.watcher.systemDidWake or event == hs.caffeinate.watcher.screensDidWake then
      scheduleReconcile()
    end
  end):start()
  scheduleReconcile()
  log.i("開始")
  return M
end

function M.stop()
  if screenWatcher then screenWatcher:stop() end
  if cafWatcher then cafWatcher:stop() end
  if settleTimer then settleTimer:stop() end
  if docked then undock() end
  log.i("停止")
end

return M
