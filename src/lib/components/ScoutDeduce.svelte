<script lang="ts">
  import { t, un } from "../i18n";
  import { unitIconUrl } from "../icons";
  import { RACES } from "../patches";
  import type { Race } from "../engine/types";
  import { buildsOf } from "../scout/builds";
  import {
    DEFAULT_TOL,
    eliminatedBy,
    isTownHall,
    isUnit,
    nameOf,
    observableIds,
    remaining,
    suggestScouting,
  } from "../scout/deduce";
  import { flat, makeScenario } from "../scout/quiz";
  import { STYLE_LABEL, clock, describeConflict, describeObs, tx } from "../scout/text";
  import type { Observation, ScoutBuild, Snapshot, Where } from "../scout/types";
  import { myRace } from "../stores/sim";
  import BuildOrder from "./BuildOrder.svelte";
  import BuildTips from "./BuildTips.svelte";
  import ClueList from "./ClueList.svelte";
  import Icon from "./Icon.svelte";
  import SceneView from "./SceneView.svelte";

  let mode: "train" | "manual" = "train";
  let race: Race = "terran";
  let openId: string | null = null;

  $: builds = buildsOf(race, $myRace);
  const MY_RACES: { id: Race | "all"; label: string }[] = [{ id: "all", label: "전체" }, ...RACES];

  // ── 훈련 시나리오 ─────────────────────────────────────────────
  let secret: ScoutBuild;
  let snaps: Snapshot[] = [];
  let shown = 0;
  /** 장면을 다 보고도 후보가 여럿 남아 정답을 열어 본 경우. */
  let revealed = false;
  let auto = false;
  /** 사용자가 지운 빌드 (자동 모드에서는 쓰지 않음). */
  let struck = new Set<string>();
  /** 이번 단서를 채점했는가. 채점 후 struck 은 정답 상태로 맞춰진다. */
  let checked = true;
  let feedback: Record<string, "wrong" | "missed" | "good"> = {};
  let mistakes = 0;

  function newScenario() {
    const pool = buildsOf(race, $myRace);
    secret = pool[Math.floor(Math.random() * pool.length)];
    snaps = makeScenario(secret, pool, Math.random);
    shown = 0;
    revealed = false;
    struck = new Set();
    checked = true;
    feedback = {};
    mistakes = 0;
    openId = null;
  }

  function setMyRace(r: Race | "all") {
    $myRace = r;
    newScenario();
  }

  function setRace(r: Race) {
    race = r;
    observations = [];
    newScenario();
  }

  function nextClue() {
    shown += 1;
    feedback = {};
    if (auto) syncStruck();
    else checked = false;
  }

  function syncStruck() {
    const alive = new Set(remaining(builds, flat(snaps.slice(0, shown))).map((b) => b.id));
    struck = new Set(builds.filter((b) => !alive.has(b.id)).map((b) => b.id));
    checked = true;
  }

  function toggleAuto() {
    if (auto && !checked) syncStruck();
  }

  function check() {
    const before = new Set(remaining(builds, flat(snaps.slice(0, shown - 1))).map((b) => b.id));
    const alive = new Set(remaining(builds, flat(snaps.slice(0, shown))).map((b) => b.id));
    feedback = {};
    for (const b of builds) {
      if (!before.has(b.id)) continue;
      const cut = struck.has(b.id);
      if (cut && alive.has(b.id)) feedback[b.id] = "wrong";
      else if (!cut && !alive.has(b.id)) feedback[b.id] = "missed";
      else if (cut) feedback[b.id] = "good";
    }
    mistakes += Object.values(feedback).filter((f) => f !== "good").length;
    syncStruck();
  }

  function toggleStrike(id: string) {
    if (mode !== "train" || checked || locked.has(id)) return;
    if (struck.has(id)) struck.delete(id);
    else struck.add(id);
    struck = struck;
  }

  // ── 직접 입력 ─────────────────────────────────────────────────
  let observations: Observation[] = [];
  let time = 90;
  let op: "atLeast" | "exactly" | "none" = "atLeast";
  let count = 1;
  let where: Where = "home";
  let tol = DEFAULT_TOL;

  $: ids = observableIds(builds);
  $: suggestions =
    mode === "manual" ? suggestScouting(remaining(builds, observations, tol), Math.max(0, ...observations.map((o) => o.t)), tol) : [];

  function addObservation(id: string) {
    const unit = isUnit(id);
    const o: Observation = {
      t: time,
      id,
      // 유닛은 "못 봤다"가 근거가 되지 않으므로 항상 "봤다"로 기록
      op: unit || op === "atLeast" ? "atLeast" : "exactly",
      n: unit ? 1 : op === "none" ? (isTownHall(id) && where === "home" ? 1 : 0) : count,
      where: unit ? "home" : where,
    };
    // 같은 시각·항목은 덮어쓴다
    observations = [...observations.filter((x) => !(x.t === o.t && x.id === id && x.where === o.where)), o].sort((a, b) => a.t - b.t);
  }

  newScenario();

  // ── 표시 ──────────────────────────────────────────────────────
  $: activeTol = mode === "train" ? DEFAULT_TOL : tol;
  // 채점 전에는 이번 단서를 뺀 상태까지만 판정을 보여준다(정답 노출 방지).
  $: judged = mode === "train" ? flat(snaps.slice(0, checked ? shown : shown - 1)) : observations;
  $: reasons = new Map(builds.map((b) => [b.id, eliminatedBy(b, judged, activeTol)]));
  $: locked = new Set(builds.filter((b) => reasons.get(b.id)).map((b) => b.id));
  $: alive = builds.filter((b) => !(mode === "train" ? struck.has(b.id) : locked.has(b.id)));
  $: solved = mode === "train" && checked && shown > 0 && (alive.length === 1 || revealed);
  $: ended = mode === "train" && checked && shown === snaps.length && !solved;
</script>

<main class="scout">
  <div class="wrap">
    <div class="head">
      <h2>{$t("빌드 추론")}</h2>
      <p class="sub">
        {mode === "train"
          ? $t("정찰할 때마다 눈에 띈 건물과 유닛 일부만 보입니다. 불가능해진 빌드를 지우며 상대 빌드를 좁혀 보세요.")
          : $t("직접 본 정보를 입력하면 가능한 빌드만 남습니다. 실전 리플레이 복기에도 쓸 수 있어요.")}
      </p>
      <div class="row">
        <button class="btn" class:on={mode === "train"} aria-pressed={mode === "train"} on:click={() => (mode = "train")}>{$t("훈련 시나리오")}</button>
        <button class="btn" class:on={mode === "manual"} aria-pressed={mode === "manual"} on:click={() => (mode = "manual")}>{$t("직접 입력")}</button>
      </div>
      <div class="row">
        <span class="sub">{$t("내 종족")}</span>
        {#each MY_RACES as r}
          <button class="btn" class:on={$myRace === r.id} aria-pressed={$myRace === r.id} on:click={() => setMyRace(r.id)}>{$t(r.label)}</button>
        {/each}
        <span class="sub vs">{$t("상대 종족")}</span>
        {#each RACES as r}
          <button class="btn" class:on={race === r.id} aria-pressed={race === r.id} on:click={() => setRace(r.id)}>{$t(r.label)}</button>
        {/each}
      </div>
    </div>

    <div class="cols">
      <section class="box side">
        <h3>{$t("정찰 정보")}</h3>
        {#if mode === "train"}
          {#if shown === 0}<p class="sub">{$t("첫 정찰 정보를 열어 시작하세요.")}</p>{/if}
          {#each snaps.slice(0, shown) as snap, i (snap)}
            <SceneView {snap} latest={i === shown - 1} />
          {/each}
          {#if shown > 0}<p class="sub">{$t("눈에 띈 것만 표시됩니다. 안 보인다고 없는 것은 아닙니다.")}</p>{/if}
          {#if solved}
            <div class="solved" role="status">
              <strong>{$t("정답")}: {$tx(secret.name)}</strong>
              {#if revealed}<p>{$t("정찰만으로는 끝까지 가릴 수 없던 상황입니다. 남은 후보 모두에 대비하는 것이 정답입니다.")}</p>{/if}
              {#if !auto}<p>{$t("판단 실수")}: {mistakes}</p>{/if}
            </div>
            <BuildTips build={secret} me={$myRace} />
            <button class="btn primary" on:click={newScenario}>{$t("새 시나리오")}</button>
          {:else}
            {#if !checked}
              <p class="sub">{$t("불가능한 빌드를 눌러 지운 뒤 확인을 누르세요.")}</p>
              <button class="btn primary" on:click={check}>{$t("확인")}</button>
            {:else}
              {#if shown > 0 && !auto && Object.keys(feedback).length > 0 && Object.values(feedback).every((f) => f === "good")}
                <p class="allgood" role="status">{$t("이번 장면 판단이 모두 맞았습니다.")}</p>
              {/if}
              {#if ended}
                <p class="sub">{$t("마지막 장면입니다. 남은 후보 중 무엇일지 정한 뒤 정답을 확인하세요.")}</p>
                <button class="btn primary" on:click={() => (revealed = true)}>{$t("정답 보기")}</button>
              {:else}
                <button class="btn primary" on:click={nextClue}>{$t("다음 정찰 정보")}</button>
              {/if}
            {/if}
            <div class="row">
              <label class="chk"><input type="checkbox" bind:checked={auto} on:change={toggleAuto} /> {$t("자동으로 지우기")}</label>
              <span class="gap"></span>
              <button class="btn" on:click={newScenario}>{$t("새 시나리오")}</button>
            </div>
          {/if}
        {:else}
          {#if observations.length === 0}<p class="sub">{$t("아직 입력한 정보가 없습니다.")}</p>{/if}
          <ClueList clues={observations} removable on:remove={(e) => (observations = observations.filter((_, i) => i !== e.detail))} />
          {#if observations.length}<button class="btn" on:click={() => (observations = [])}>{$t("모두 지우기")}</button>{/if}

          <div class="entry">
            <h3>{$t("무엇을 봤나요?")}</h3>
            <label class="slide">
              <span>{$t("확인 시각")} <b>{clock(time)}</b></span>
              <input type="range" min="15" max="270" step="5" bind:value={time} />
            </label>
            <div class="row">
              <button class="btn" class:on={where === "home"} aria-pressed={where === "home"} on:click={() => (where = "home")}>{$t("본진·앞마당")}</button>
              <button class="btn" class:on={where === "proxy"} aria-pressed={where === "proxy"} on:click={() => { where = "proxy"; if (op !== "atLeast") op = "atLeast"; }}>{$t("전진")}</button>
            </div>
            <div class="row">
              <label class="num">{$t("개수")} <input type="number" min="1" max="8" bind:value={count} on:change={() => (count = Math.min(8, Math.max(1, Math.round(count || 1))))} disabled={op === "none"} /></label>
              <button class="btn" class:on={op === "atLeast"} aria-pressed={op === "atLeast"} on:click={() => (op = "atLeast")}>{count}{$t("개 이상")}</button>
              <button class="btn" class:on={op === "exactly"} aria-pressed={op === "exactly"} disabled={where === "proxy"} on:click={() => (op = "exactly")}>{$t("정확히")} {count}{$t("개")}</button>
              <button class="btn" class:on={op === "none"} aria-pressed={op === "none"} disabled={where === "proxy"} on:click={() => (op = "none")}>{$t("없음")}</button>
            </div>
            <span class="sub">{$t("건물")}</span>
            <div class="icons">
              {#each ids.buildings as id}
                <button class="ico" title={$un(id, nameOf(id))} aria-label={$un(id, nameOf(id))} on:click={() => addObservation(id)}>
                  <Icon src={unitIconUrl(id)} label={$un(id, nameOf(id))} size={36} />
                </button>
              {/each}
            </div>
            <span class="sub">{$t("유닛")}</span>
            <div class="icons">
              {#each ids.units as id}
                <button class="ico" title={$un(id, nameOf(id))} aria-label={$un(id, nameOf(id))} on:click={() => addObservation(id)}>
                  <Icon src={unitIconUrl(id)} label={$un(id, nameOf(id))} size={36} />
                </button>
              {/each}
            </div>
            <label class="slide">
              <span>{$t("오차 허용")} <b>±{tol}{$t("초")}</b></span>
              <input type="range" min="0" max="25" step="5" bind:value={tol} />
            </label>
          </div>
          {#if suggestions.length}
            <div class="entry">
              <h3>{$t("다음에 확인하면 좋은 것")}</h3>
              <ul class="sug">
                {#each suggestions as s}
                  <li><time>{clock(s.t)}</time> <Icon src={unitIconUrl(s.id)} label={$un(s.id, nameOf(s.id))} size={24} /> {$un(s.id, nameOf(s.id))}</li>
                {/each}
              </ul>
            </div>
          {/if}
        {/if}
      </section>

      <section class="board">
        <div class="row">
          <h3 aria-live="polite">{$t("가능한 빌드")} {alive.length} / {builds.length}</h3>
        </div>
        {#if mode === "manual" && alive.length === 0}
          <p class="nomatch">{$t("입력한 정보와 맞는 빌드가 도감에 없습니다. 시각이나 개수를 다시 확인하거나 오차 허용을 늘려 보세요.")}</p>
        {/if}
        <div class="cards">
          {#each builds as b (b.id)}
            {@const out = mode === "train" ? struck.has(b.id) : locked.has(b.id)}
            {@const why = reasons.get(b.id)}
            {@const fb = mode === "train" ? feedback[b.id] : undefined}
            <article class="card" class:out class:answer={solved && b.id === secret.id} class:wide={openId === b.id}>
              <button
                class="main"
                disabled={mode === "manual" || checked || locked.has(b.id)}
                aria-pressed={mode === "train" ? out : undefined}
                on:click={() => toggleStrike(b.id)}
              >
                <span class="top"><span class="name">{$tx(b.name)}</span><span class="tag {b.style}">{$t(STYLE_LABEL[b.style])}</span></span>
                <span class="desc">{$tx(b.desc)}</span>
              </button>
              {#if fb}
                <p class="fb {fb}">{fb === "good" ? "✓" : "✗"} {$t(fb === "wrong" ? "아직 가능한데 지움" : fb === "missed" ? "놓침" : "잘 지움")}</p>
              {/if}
              {#if out && why}
                <p class="why"><time>{clock(why.obs.t)}</time> {$describeObs(why.obs)} → {$describeConflict(why.obs, why.conflict)}</p>
              {/if}
              <button class="more" aria-expanded={openId === b.id} on:click={() => (openId = openId === b.id ? null : b.id)}>
                {openId === b.id ? $t("접기") : $t("팁과 빌드 순서 보기")}
              </button>
              {#if openId === b.id}
                <BuildTips build={b} me={$myRace} />
                <BuildOrder build={b} />
              {/if}
            </article>
          {/each}
        </div>
        <p class="sub">{$t("12일꾼 시작(5.0.17) 기준, 실제 공개 빌드의 타이밍입니다.")}</p>
      </section>
    </div>
  </div>
</main>

<style>
  .wrap {
    max-width: 1280px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .head {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .gap {
    flex: 1;
  }
  .vs {
    margin-left: 16px;
  }
  .cols {
    display: grid;
    grid-template-columns: 370px minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 12px;
    position: sticky;
    top: 0;
  }
  .solved {
    background: var(--s-ok-bg);
    border-radius: 6px;
    padding: 10px 12px;
    font-size: 13px;
    line-height: 1.5;
  }
  .solved p {
    margin: 6px 0 0;
  }
  .allgood {
    margin: 0;
    font-size: 13px;
    color: var(--s-ok);
    font-weight: 600;
  }
  .chk {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    cursor: pointer;
  }
  .entry {
    border-top: 1px solid var(--s-line);
    padding-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .slide {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
  }
  .slide b {
    font-variant-numeric: tabular-nums;
  }
  .num {
    font-size: 13px;
  }
  .num input {
    width: 52px;
    padding: 7px;
    font: inherit;
    background: var(--s-card);
    color: var(--s-text);
    border: 1px solid var(--s-line);
    border-radius: 6px;
  }
  .icons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ico {
    padding: 3px;
    border: 1px solid var(--s-line);
    border-radius: 6px;
    background: var(--s-card);
    cursor: pointer;
    line-height: 0;
  }
  .ico:hover {
    border-color: var(--s-accent);
  }
  .sug {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 13px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .sug li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sug time {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .board {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .nomatch {
    margin: 0;
    padding: 10px 12px;
    border-radius: 6px;
    background: var(--s-warn-bg);
    font-size: 13px;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
    gap: 10px;
    align-items: start;
  }
  .card {
    background: var(--s-card);
    border: 1px solid var(--s-line);
    border-radius: 8px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .card.wide {
    grid-column: 1 / -1;
  }
  .card.answer {
    border-color: var(--s-ok);
    box-shadow: inset 0 0 0 1px var(--s-ok);
  }
  .card.out .main {
    opacity: 0.55;
  }
  .card.out .name {
    text-decoration: line-through;
  }
  .main {
    all: unset;
    display: flex;
    flex-direction: column;
    gap: 6px;
    cursor: pointer;
  }
  .main:disabled {
    cursor: default;
  }
  .main:not(:disabled):hover .name {
    color: var(--s-accent);
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .name {
    font-weight: 700;
    font-size: 14px;
  }
  .desc {
    font-size: 13px;
    line-height: 1.5;
    color: var(--s-sub);
  }
  .tag {
    flex: none;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
  }
  .tag.macro {
    background: var(--s-ok-bg);
    color: var(--s-ok);
  }
  .tag.pressure {
    background: var(--s-warn-bg);
    color: var(--s-warn);
  }
  .tag.allin {
    background: var(--s-bad-bg);
    color: var(--s-bad);
  }
  .fb,
  .why {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
  }
  .fb {
    font-weight: 700;
    color: var(--s-bad);
  }
  .fb.good {
    color: var(--s-ok);
  }
  .more {
    align-self: flex-start;
    border: none;
    background: none;
    padding: 4px 0;
    font: inherit;
    font-size: 12px;
    color: var(--s-accent);
    cursor: pointer;
  }
  @media (max-width: 860px) {
    .cols {
      grid-template-columns: minmax(0, 1fr);
    }
    .side {
      position: static;
    }
  }
</style>
