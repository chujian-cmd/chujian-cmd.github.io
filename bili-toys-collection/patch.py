#!/usr/bin/env python3
"""Apply crack patches to the new-toys-1115-cracked collection.
Every target file is backed up to <target>/backup/ BEFORE modification.
Each replacement asserts an exact occurrence count; any mismatch aborts that patch."""
import os, shutil

ROOT = os.path.expanduser("~/workspace/new-toys-1115-cracked")

results = []

def patch(target, rel, replacements, note):
    path = os.path.join(ROOT, target, rel)
    with open(path, encoding="utf-8") as f:
        src = f.read()
    bakdir = os.path.join(ROOT, target, "backup")
    os.makedirs(bakdir, exist_ok=True)
    bak = os.path.join(bakdir, rel.replace("/", "__"))
    if not os.path.exists(bak):
        shutil.copy2(path, bak)
    new = src
    applied = []
    for old, newtext, expect in replacements:
        cnt = new.count(old)
        if cnt != expect:
            results.append((f"{target}/{rel}", f"ABORT: expected {expect} of {old[:60]!r}, found {cnt}"))
            return
        new = new.replace(old, newtext)
        applied.append(old[:50])
    with open(path, "w", encoding="utf-8") as f:
        f.write(new)
    results.append((f"{target}/{rel}", f"OK ({note}): " + " | ".join(applied)))

# ---------- 1. hunaoweiqi: all heroes unlocked ----------
# LOCKED_HEROES drives everything: initial unlockedHeroes set, isLocked(),
# and the load-progress re-derivation all read it. Emptying it unlocks all 6 heroes.
patch("toy-hunaoweiqi", "index.html", [
    ("const LOCKED_HEROES = ['shen', 'kejie', 'zhanying'];",
     "const LOCKED_HEROES = []; // [破解] 全部棋手默认解锁（原：柯洁=点赞、战鹰=投币、阿尔法狗=关注作者）", 1),
], "棋手全解锁")

# ---------- 2. feidudu: all vehicles unlocked + start money maxed ----------
patch("toy-feidudu", "src/systems/unlock.js", [
    ("""async function refreshUnlocks() {
  /* 仅"非真实 Toy 环境"(SDK 未加载 / 外部浏览器 unsupported)才全部解锁, 方便站外试玩 */""",
     """async function refreshUnlocks() {
  for (const k in unlocks) unlocks[k] = true; // [破解] 全部载具默认解锁，不再校验点赞/投币/收藏/关注
  return;
  /* 仅"非真实 Toy 环境"(SDK 未加载 / 外部浏览器 unsupported)才全部解锁, 方便站外试玩 */""", 1),
    ("  return !!unlocks[type];",
     "  return true; // [破解] 载具全部可选", 1),
], "载具全解锁")

patch("toy-feidudu", "src/core/state.js", [
    ("const unlocks = { rider: false, cow: false, car: false, train: false };",
     "const unlocks = { rider: true, cow: true, car: true, train: true }; // [破解] 初始即全解锁", 1),
], "解锁初值")

patch("toy-feidudu", "src/core/config.js", [
    ("const START_MONEY = 100; // 开局金钱",
     "const START_MONEY = 999999; // 开局金钱 [破解] 拉满", 1),
], "开局金钱拉满")

for r in results:
    print(r[0], "->", r[1])
