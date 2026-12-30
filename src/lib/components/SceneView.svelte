<script lang="ts">
  // 한 번의 정찰에서 눈에 띈 것들. 여기 없는 것은 "없음"이 아니라 "못 봄"이다.
  import { t, un } from "../i18n";
  import { unitIconUrl } from "../icons";
  import { isTownHall, nameOf } from "../scout/deduce";
  import { clock } from "../scout/text";
  import type { Observation, Snapshot } from "../scout/types";
  import Icon from "./Icon.svelte";

  export let snap: Snapshot;
  export let latest = false;

  const isBase = (o: Observation) => isTownHall(o.id) && o.where === "home";
  const noNatural = (o: Observation) => isBase(o) && o.op === "exactly";
</script>

<section class="scene" class:latest>
  <h4><time>{clock(snap.t)}</time> {$t("에 본 장면")}</h4>
  <ul>
    {#each snap.obs as o}
      <li class:wip={o.state === "wip"} class:none={noNatural(o)}>
        <span class="ic">
          <Icon src={unitIconUrl(o.id)} label={$un(o.id, nameOf(o.id))} size={40} />
          {#if !noNatural(o)}<b class="n">×{o.n}</b>{/if}
        </span>
        <span class="txt">
          {#if noNatural(o)}
            {$t("앞마당 비어 있음")}
          {:else}
            {#if o.where === "proxy"}<em>{$t("전진")}</em>{/if}
            {isBase(o) ? $t(o.state === "wip" ? "확장 기지" : "기지") : $un(o.id, nameOf(o.id))}
            {#if o.state === "wip"}<small>{$t("건설 중")}</small>{/if}
          {/if}
        </span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .scene {
    border: 1px solid var(--s-line);
    border-radius: 8px;
    padding: 10px 12px;
  }
  .scene.latest {
    border-color: var(--s-accent);
    box-shadow: inset 0 0 0 1px var(--s-accent);
  }
  h4 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--s-sub);
  }
  time {
    font-size: 18px;
    font-weight: 800;
    color: var(--s-text);
    font-variant-numeric: tabular-nums;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(135px, 1fr));
    gap: 8px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 13px;
    line-height: 1.35;
  }
  .ic {
    position: relative;
    flex: none;
    line-height: 0;
  }
  .wip .ic {
    outline: 2px dashed var(--s-warn);
    outline-offset: 1px;
    border-radius: 4px;
  }
  .none .ic {
    filter: grayscale(1);
    opacity: 0.45;
  }
  .n {
    position: absolute;
    right: -3px;
    bottom: -3px;
    padding: 0 4px;
    border-radius: 4px;
    font-size: 12px;
    line-height: 16px;
    background: var(--s-text);
    color: var(--s-card);
  }
  .txt {
    min-width: 0;
  }
  em {
    font-style: normal;
    font-weight: 700;
    color: var(--s-bad);
  }
  small {
    display: block;
    font-size: 11px;
    font-weight: 700;
    color: var(--s-warn);
  }
</style>
