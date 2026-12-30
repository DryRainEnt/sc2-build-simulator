<script lang="ts">
  import { onDestroy } from "svelte";
  import { writable } from "svelte/store";
  import { t } from "../i18n";
  import { RACES } from "../patches";
  import type { Race } from "../engine/types";
  import { buildsOf } from "../scout/builds";
  import { eliminatedBy } from "../scout/deduce";
  import { LEVELS, QUESTIONS, flat, makeQuiz, scoreFor, type Difficulty, type Question } from "../scout/quiz";
  import { clock, describeConflict, describeObs, tx } from "../scout/text";
  import { loadLS, myRace, persist } from "../stores/sim";
  import BuildOrder from "./BuildOrder.svelte";
  import BuildTips from "./BuildTips.svelte";
  import SceneView from "./SceneView.svelte";

  type RaceChoice = Race | "all";
  const DIFFS: { id: Difficulty; label: string }[] = [
    { id: "easy", label: "쉬움" },
    { id: "normal", label: "보통" },
    { id: "hard", label: "어려움" },
  ];
  const RACE_CHOICES: { id: RaceChoice; label: string }[] = [{ id: "all", label: "전체" }, ...RACES];

  const best = writable<Record<string, number>>(loadLS("scbs-quiz-best", {}));
  persist(best, "scbs-quiz-best");

  let phase: "setup" | "play" | "done" = "setup";
  let race: RaceChoice = "all";
  let level: Difficulty = "normal";

  let questions: Question[] = [];
  let index = 0;
  /** 고른 빌드 id. "" = 시간 초과, null = 아직. */
  let chosen: string | null = null;
  let answers: string[] = [];
  let score = 0;
  let gained = 0;
  let streak = 0;
  let newBest = false;
  let showOrder = false;

  let left = 1; // 남은 시간 비율
  let deadline = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  // 내 종족을 고르기 전(전체) 기록은 기존 키를 그대로 쓴다.
  $: key = $myRace === "all" ? `${race}:${level}` : `${$myRace}v${race}:${level}`;
  $: q = questions[index];
  $: limit = LEVELS[level].seconds;
  $: correctCount = answers.filter((a, i) => a === questions[i]?.answer.id).length;

  function stop() {
    clearInterval(timer);
  }
  onDestroy(stop);

  function ask() {
    chosen = null;
    showOrder = false;
    left = 1;
    deadline = performance.now() + limit * 1000;
    stop();
    timer = setInterval(() => {
      left = Math.max(0, (deadline - performance.now()) / (limit * 1000));
      if (left === 0) choose("");
    }, 100);
  }

  function start() {
    questions = makeQuiz(race === "all" ? RACES.map((r) => buildsOf(r.id, $myRace)) : [buildsOf(race, $myRace)], level, Math.random);
    index = 0;
    answers = [];
    score = 0;
    streak = 0;
    newBest = false;
    phase = "play";
    ask();
  }

  function choose(id: string) {
    if (chosen !== null) return;
    stop();
    left = Math.max(0, (deadline - performance.now()) / (limit * 1000));
    chosen = id;
    answers = [...answers, id];
    const ok = id === q.answer.id;
    streak = ok ? streak + 1 : 0;
    gained = scoreFor(ok, left, streak);
    score += gained;
  }

  function next() {
    if (index + 1 < questions.length) {
      index += 1;
      ask();
      return;
    }
    newBest = score > ($best[key] ?? 0);
    if (newBest) best.update((b) => ({ ...b, [key]: score }));
    phase = "done";
  }

  function quit() {
    stop();
    phase = "setup";
  }

  function onKey(e: KeyboardEvent) {
    if (phase !== "play" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (chosen === null) {
      const c = q.choices[Number(e.key) - 1];
      if (c) choose(c.id);
    } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) {
      next();
    }
  }

  const nameById = (item: Question, id: string) => item.choices.find((c) => c.id === id)?.name;
</script>

<svelte:window on:keydown={onKey} />

<main class="scout">
  <div class="wrap">
    {#if phase === "setup"}
      <h2>{$t("스피드 퀴즈")}</h2>
      <p class="sub">{$t("어느 시점에 언뜻 본 건물과 유닛만으로 상대 빌드를 맞혀 보세요. 빠를수록, 연속으로 맞힐수록 점수가 높습니다.")}</p>
      <div class="box setup">
        <h3>{$t("내 종족")}</h3>
        <div class="row">
          {#each RACE_CHOICES as r}
            <button class="btn" class:on={$myRace === r.id} aria-pressed={$myRace === r.id} on:click={() => ($myRace = r.id)}>{$t(r.label)}</button>
          {/each}
        </div>
        <h3>{$t("상대 종족")}</h3>
        <div class="row">
          {#each RACE_CHOICES as r}
            <button class="btn" class:on={race === r.id} aria-pressed={race === r.id} on:click={() => (race = r.id)}>{$t(r.label)}</button>
          {/each}
        </div>
        <h3>{$t("난이도")}</h3>
        <div class="row">
          {#each DIFFS as d}
            <button class="btn" class:on={level === d.id} aria-pressed={level === d.id} on:click={() => (level = d.id)}>
              {$t(d.label)} · {LEVELS[d.id].seconds}{$t("초")}
            </button>
          {/each}
        </div>
        <p class="sub">{$t("한 번에 눈에 띄는 정도")}: {$t("약")} {Math.round(LEVELS[level].visibility * 100)}%</p>
        {#if LEVELS[level].similar}<p class="sub">{$t("헷갈리는 빌드끼리 묶어 출제")}</p>{/if}
        <div class="row">
          <button class="btn primary" on:click={start}>{$t("시작하기")}</button>
          <span class="sub">{QUESTIONS} {$t("문제")} · {$t("최고 점수")} {$best[key] ?? 0}</span>
        </div>
      </div>
      <p class="sub">{$t("키보드 1~4로 고르고 Enter로 넘어갈 수 있습니다.")}</p>
      <p class="sub">{$t("12일꾼 시작(5.0.17) 기준, 실제 공개 빌드의 타이밍입니다.")}</p>
    {:else if phase === "play"}
      <div class="row hud">
        <span>{$t("문제")} <b>{index + 1}/{questions.length}</b></span>
        <span>{$t("점수")} <b>{score}</b></span>
        <span>{$t("연속")} <b>{streak}</b></span>
        <span class="gap"></span>
        <button class="btn" on:click={quit}>{$t("그만두기")}</button>
      </div>
      <div class="bar" class:low={left < 0.3} role="timer" aria-label="{Math.ceil(left * limit)}{$t('초')}"><i style="transform: scaleX({left})"></i></div>

      <div class="box scenes">
        {#each q.snaps as snap}<SceneView {snap} />{/each}
        <p class="sub">{$t("눈에 띈 것만 표시됩니다. 안 보인다고 없는 것은 아닙니다.")}</p>
      </div>
      <h2>{$t(RACES.find((r) => r.id === q.answer.race)?.label ?? "")} · {$t("상대는 무슨 빌드일까요?")}</h2>
      <div class="choices">
        {#each q.choices as c, i (c.id)}
          {@const why = chosen !== null ? eliminatedBy(c, flat(q.snaps)) : null}
          <button
            class="choice"
            class:right={chosen !== null && c.id === q.answer.id}
            class:wrong={chosen === c.id && c.id !== q.answer.id}
            disabled={chosen !== null}
            on:click={() => choose(c.id)}
          >
            <span class="no">{chosen === null ? i + 1 : c.id === q.answer.id ? "✓" : "✗"}</span>
            <span class="body">
              <b>{$tx(c.name)}</b>
              {#if why}<small>{clock(why.obs.t)} {$describeObs(why.obs)} → {$describeConflict(why.obs, why.conflict)}</small>{/if}
            </span>
          </button>
        {/each}
      </div>
      {#if chosen !== null}
        <div class="box verdict" class:ok={chosen === q.answer.id} role="status">
          <div class="row">
            <h3>{$t(chosen === q.answer.id ? "정답입니다" : chosen === "" ? "시간 초과" : "오답입니다")}{gained ? ` +${gained}` : ""}</h3>
            <span class="gap"></span>
            <button class="btn primary" on:click={next}>{index + 1 < questions.length ? $t("다음 문제") : $t("결과 보기")}</button>
          </div>
          <p>{$tx(q.answer.desc)}</p>
          <BuildTips build={q.answer} me={$myRace} />
          <button class="btn" aria-expanded={showOrder} on:click={() => (showOrder = !showOrder)}>{showOrder ? $t("접기") : $t("빌드 순서 보기")}</button>
          {#if showOrder}<BuildOrder build={q.answer} />{/if}
        </div>
      {/if}
    {:else}
      <h2>{$t("결과")}</h2>
      <div class="box setup">
        <p class="total">{score}</p>
        {#if newBest}<p class="nb">{$t("최고 기록 경신!")}</p>{/if}
        <p class="sub">{$t("정답률")} {correctCount}/{questions.length} · {$t("최고 점수")} {$best[key] ?? 0}</p>
        <div class="row">
          <button class="btn primary" on:click={start}>{$t("다시 풀기")}</button>
          <button class="btn" on:click={quit}>{$t("설정 바꾸기")}</button>
        </div>
      </div>
      <ol class="review">
        {#each questions as item, i}
          {@const ok = answers[i] === item.answer.id}
          {@const mine = nameById(item, answers[i])}
          <li class="box">
            <span class:good={ok} class:bad={!ok}>{ok ? "✓" : "✗"}</span>
            <span>
              <b>{$tx(item.answer.name)}</b>
              {#if !ok}<small>{$t("내 답")}: {mine ? $tx(mine) : $t("시간 초과")}</small>{/if}
            </span>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</main>

<style>
  .wrap {
    max-width: 760px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .scenes {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .setup {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .hud {
    gap: 18px;
    font-size: 14px;
  }
  .hud b {
    font-variant-numeric: tabular-nums;
  }
  .gap {
    flex: 1;
  }
  .bar {
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
    background: var(--s-line);
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--s-accent);
    transform-origin: left;
  }
  .bar.low i {
    background: var(--s-bad);
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 10px;
  }
  .choice {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    text-align: left;
    padding: 12px;
    min-height: 56px;
    border: 1px solid var(--s-line);
    border-radius: 8px;
    background: var(--s-card);
    color: var(--s-text);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .choice:hover:not(:disabled) {
    border-color: var(--s-accent);
  }
  .choice:disabled {
    cursor: default;
  }
  .choice.right {
    background: var(--s-ok-bg);
    border-color: var(--s-ok);
  }
  .choice.wrong {
    background: var(--s-bad-bg);
    border-color: var(--s-bad);
  }
  .no {
    flex: none;
    width: 22px;
    font-weight: 700;
    color: var(--s-sub);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  small {
    display: block;
    font-size: 12px;
    line-height: 1.5;
    color: var(--s-sub);
  }
  .verdict {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    font-size: 13px;
    line-height: 1.5;
  }
  .verdict > .btn {
    align-self: flex-start;
  }
  .verdict p {
    margin: 0;
  }
  .verdict h3 {
    color: var(--s-bad);
    font-size: 16px;
  }
  .verdict.ok h3 {
    color: var(--s-ok);
  }
  .total {
    margin: 0;
    font-size: 40px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  .nb {
    margin: 0;
    color: var(--s-ok);
    font-weight: 700;
  }
  .review {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .review li {
    display: flex;
    gap: 10px;
    padding: 10px 12px;
    font-size: 14px;
  }
  .good {
    color: var(--s-ok);
    font-weight: 700;
  }
  .bad {
    color: var(--s-bad);
    font-weight: 700;
  }
</style>
