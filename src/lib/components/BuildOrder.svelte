<script lang="ts">
  import { t, un } from "../i18n";
  import { unitIconUrl } from "../icons";
  import { nameOf } from "../scout/deduce";
  import { clock } from "../scout/text";
  import type { ScoutBuild } from "../scout/types";
  import Icon from "./Icon.svelte";

  export let build: ScoutBuild;
</script>

<ol class="order">
  {#each build.steps as s}
    <li>
      <time>{clock(s.t)}</time>
      <Icon src={unitIconUrl(s.id)} label={$un(s.id, nameOf(s.id))} size={22} />
      <span>{s.where === "proxy" ? `${$t("전진")} ` : ""}{$un(s.id, nameOf(s.id))}{s.n > 1 ? ` ×${s.n}` : ""}</span>
    </li>
  {/each}
</ol>
<a href={build.source} target="_blank" rel="noopener noreferrer">{$t("원본 빌드")} ↗</a>

<style>
  .order {
    list-style: none;
    margin: 0 0 8px;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 4px 12px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }
  time {
    font-variant-numeric: tabular-nums;
    color: var(--s-sub);
    min-width: 32px;
  }
  a {
    font-size: 12px;
    color: var(--s-accent);
  }
</style>
