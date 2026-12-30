<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { un, t } from "../i18n";
  import { unitIconUrl } from "../icons";
  import { nameOf } from "../scout/deduce";
  import { clock, describeObs } from "../scout/text";
  import type { Observation } from "../scout/types";
  import Icon from "./Icon.svelte";

  export let clues: Observation[];
  /** 마지막 항목 강조 (방금 공개된 단서). */
  export let highlightLast = false;
  export let removable = false;
  const dispatch = createEventDispatcher<{ remove: number }>();
</script>

<ol class="clues">
  {#each clues as c, i (c)}
    <li class:latest={highlightLast && i === clues.length - 1}>
      <time>{clock(c.t)}</time>
      <span class="ic" class:none={c.n === 0}><Icon src={unitIconUrl(c.id)} label={$un(c.id, nameOf(c.id))} size={32} /></span>
      <span class="txt">{$describeObs(c)}</span>
      {#if removable}
        <button class="rm" aria-label="{$t('삭제')}: {$describeObs(c)}" on:click={() => dispatch("remove", i)}>✕</button>
      {/if}
    </li>
  {/each}
</ol>

<style>
  .clues {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border: 1px solid var(--s-line);
    border-radius: 6px;
    font-size: 14px;
  }
  li.latest {
    border-color: var(--s-accent);
    box-shadow: inset 0 0 0 1px var(--s-accent);
  }
  time {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    min-width: 36px;
  }
  .ic {
    position: relative;
    display: inline-flex;
  }
  .ic.none {
    filter: grayscale(1);
    opacity: 0.6;
  }
  .txt {
    flex: 1;
    min-width: 0;
  }
  .rm {
    border: none;
    background: none;
    color: var(--s-sub);
    cursor: pointer;
    padding: 6px 8px;
  }
</style>
