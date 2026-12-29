<script lang="ts">
  // 빌드별 상황 팁: 만났을 때 / 못 보고 당했을 때 / 내가 쓰다 들켰을 때.
  import type { Race } from "../engine/types";
  import { t } from "../i18n";
  import { RACES } from "../patches";
  import { tx } from "../scout/text";
  import { TIPS } from "../scout/tips";
  import type { ScoutBuild } from "../scout/types";

  export let build: ScoutBuild;
  /** 내 종족. "all" 이면 만날 수 있는 매치업을 모두 보여준다. */
  export let me: Race | "all" = "all";

  $: tips = TIPS[build.id];
  $: late = RACES.flatMap((r) => {
    const text = tips.late[r.id];
    return text && (me === "all" || me === r.id) ? [{ label: r.label, text }] : [];
  });
</script>

<dl class="tips">
  <div>
    <dt>{$t("미리 알아챘다면")}</dt>
    <dd>{$tx(build.answer)}</dd>
  </div>
  <div>
    <dt>{$t("못 보고 당했다면")}</dt>
    {#each late as l}
      <dd>{#if me === "all"}<b>{$t(l.label)}</b>{/if} {$tx(l.text)}</dd>
    {/each}
  </div>
  <div>
    <dt>{$t("내가 쓰다 들켰다면")}</dt>
    <dd>{$tx(tips.exposed)}</dd>
  </div>
</dl>

<style>
  .tips {
    margin: 0 0 6px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 13px;
    line-height: 1.55;
  }
  dt {
    font-weight: 700;
    color: var(--s-accent);
  }
  dd {
    margin: 2px 0 0;
  }
  dd b {
    margin-right: 4px;
  }
</style>
