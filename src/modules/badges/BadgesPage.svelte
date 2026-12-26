<!-- Badges. Routen: #/badges (Meine), /all, /manage, /scan, /link und #/badges/b/<id> für ein einzelnes. -->
<script lang="ts">
  import BadgeDetail from "./BadgeDetail.svelte";
  import BadgesOverview from "./BadgesOverview.svelte";

  let { params }: { params: string[] } = $props();
</script>

{#if params[0] === "b" && params[1]}
  {#key params[1]}<BadgeDetail id={params[1]} />{/key}
{:else}
  <BadgesOverview {params} />
{/if}
