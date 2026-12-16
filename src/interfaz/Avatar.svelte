<script lang="ts">
  import type { Cara } from "../datos/grupo";

  /** Dibujos propios, sobre un lienzo de 64. Solo decora: el nombre va siempre escrito al lado. */
  const { cara }: { cara: Cara } = $props();
</script>

{#snippet ojos(x: number, y: number, r = 3.2)}
  <circle cx={32 - x} cy={y} {r} fill="#1d1b2e" />
  <circle cx={32 + x} cy={y} {r} fill="#1d1b2e" />
{/snippet}

<svg class="avatar" data-color={cara.color} viewBox="0 0 64 64" aria-hidden="true">
  <circle class="avatar__fondo" cx="32" cy="32" r="32" />
  {#if cara.avatar === "zorro"}
    <path fill="#e9762b" d="M11 9L28 20H36L53 9L54 32Q50 46 32 56Q14 46 10 32Z" />
    <path fill="#fff4e6" d="M10 32Q22 33 32 54Q42 33 54 32Q50 46 32 56Q14 46 10 32Z" />
    <path fill="#5b2a14" d="M14 14L23 20L14 27ZM50 14L41 20L50 27Z" />
    {@render ojos(9, 33)}
    <circle cx="32" cy="53" r="4" fill="#1d1b2e" />
  {:else if cara.avatar === "buho"}
    <path fill="#8a5a3c" d="M12 10L25 17H39L52 10V36Q52 56 32 56T12 36Z" />
    <path fill="#e8c9a0" d="M20 44Q32 36 44 44Q42 56 32 56T20 44Z" />
    <circle cx="23" cy="30" r="10" fill="#fff8ea" /><circle cx="41" cy="30" r="10" fill="#fff8ea" />
    {@render ojos(9, 30, 5)}
    <path fill="#f2a33a" d="M28 36H36L32 44Z" />
  {:else if cara.avatar === "gato"}
    <path fill="#5d6378" d="M12 10L26 20H38L52 10L53 36Q50 55 32 55T11 36Z" />
    <path fill="#f0a9b4" d="M16 17L23 22L16 27ZM48 17L41 22L48 27Z" />
    <ellipse cx="22" cy="34" rx="5" ry="6" fill="#e8ecc0" /><ellipse cx="42" cy="34" rx="5" ry="6" fill="#e8ecc0" />
    <ellipse cx="22" cy="34" rx="1.8" ry="5" fill="#1d1b2e" /><ellipse cx="42" cy="34" rx="1.8" ry="5" fill="#1d1b2e" />
    <path fill="#f0a9b4" d="M29 42H35L32 46Z" />
    <path stroke="#e8ebf5" stroke-width="1.6" stroke-linecap="round" d="M6 40L19 42M6 48L19 46M58 40L45 42M58 48L45 46" />
  {:else if cara.avatar === "oso"}
    <circle cx="15" cy="18" r="8" fill="#7a4a2b" /><circle cx="49" cy="18" r="8" fill="#7a4a2b" />
    <circle cx="15" cy="18" r="4" fill="#d79a6b" /><circle cx="49" cy="18" r="4" fill="#d79a6b" />
    <circle cx="32" cy="34" r="22" fill="#94603a" />
    <ellipse cx="32" cy="43" rx="11" ry="9" fill="#e9c49c" />
    {@render ojos(9, 31)}
    <ellipse cx="32" cy="39" rx="4.5" ry="3.2" fill="#1d1b2e" />
    <path fill="none" stroke="#1d1b2e" stroke-width="1.8" stroke-linecap="round" d="M32 42V45M27 46Q32 50 37 46" />
  {:else if cara.avatar === "pinguino"}
    <path fill="#27304f" d="M10 38Q10 10 32 10T54 38Q54 57 32 57T10 38Z" />
    <path fill="#fbfdff" d="M32 24Q24 16 18 26T22 50Q32 58 42 50T46 26T32 24Z" />
    {@render ojos(8, 33)}
    <path fill="#f29a2e" d="M25 40Q32 35 39 40Q32 48 25 40Z" />
    <circle cx="19" cy="42" r="3" fill="#f7b9c2" /><circle cx="45" cy="42" r="3" fill="#f7b9c2" />
  {:else if cara.avatar === "reno"}
    <path
      fill="none"
      stroke="#e2bd87"
      stroke-width="3.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      d="M25 20L16 5M19 11L9 10M39 20L48 5M45 11L55 10"
    />
    <path fill="#8b5a36" d="M8 21Q17 18 22 26L18 32Q10 30 8 21ZM56 21Q47 18 42 26L46 32Q54 30 56 21Z" />
    <path fill="#a8713f" d="M18 28Q18 17 32 17T46 28Q46 38 43 48T32 58T21 48T18 28Z" />
    <ellipse cx="32" cy="48" rx="11" ry="9" fill="#e8c79d" />
    {@render ojos(7.5, 32)}
    <ellipse cx="32" cy="45" rx="5" ry="4" fill="#5b2a1c" />
  {:else if cara.avatar === "conejo"}
    <path fill="#efe9f2" d="M21 28Q10 4 19 2T29 24ZM43 28Q54 4 45 2T35 24Z" />
    <path fill="#f3aebb" d="M22 22Q16 8 19.5 7T26 21ZM42 22Q48 8 44.5 7T38 21Z" />
    <circle cx="32" cy="39" r="19" fill="#efe9f2" />
    {@render ojos(8, 36)}
    <path fill="#f08fa2" d="M29 42H35L32 45.5Z" />
    <path fill="#fff" stroke="#b9b1c4" d="M29 48H35V54H29ZM32 48V54" />
  {:else if cara.avatar === "panda"}
    <circle cx="14" cy="17" r="8" fill="#23232f" /><circle cx="50" cy="17" r="8" fill="#23232f" />
    <circle cx="32" cy="34" r="23" fill="#fafafa" />
    <ellipse cx="22" cy="33" rx="6" ry="8" fill="#23232f" transform="rotate(28 22 33)" />
    <ellipse cx="42" cy="33" rx="6" ry="8" fill="#23232f" transform="rotate(-28 42 33)" />
    <circle cx="23" cy="32" r="2.4" fill="#fff" /><circle cx="41" cy="32" r="2.4" fill="#fff" />
    <ellipse cx="32" cy="43" rx="4" ry="3" fill="#23232f" />
    <path fill="none" stroke="#23232f" stroke-width="1.8" stroke-linecap="round" d="M27 49Q32 53 37 49" />
  {:else if cara.avatar === "koala"}
    <circle cx="12" cy="24" r="11" fill="#8d95a6" /><circle cx="52" cy="24" r="11" fill="#8d95a6" />
    <circle cx="12" cy="24" r="6" fill="#f0c6cf" /><circle cx="52" cy="24" r="6" fill="#f0c6cf" />
    <ellipse cx="32" cy="35" rx="20" ry="21" fill="#a7afbf" />
    {@render ojos(10, 31)}
    <ellipse cx="32" cy="38" rx="5.5" ry="8" fill="#343848" />
    <path fill="none" stroke="#343848" stroke-width="1.8" stroke-linecap="round" d="M27 50Q32 53 37 50" />
  {:else if cara.avatar === "pulpo"}
    <path
      fill="#c8577e"
      d="M12 30Q12 9 32 9T52 30V46Q52 54 47 54T42 47Q42 56 37 56T32 48Q32 56 27 56T22 47Q22 54 17 54T12 46Z"
    />
    <circle cx="24" cy="29" r="6.5" fill="#fff" /><circle cx="40" cy="29" r="6.5" fill="#fff" />
    {@render ojos(8, 30)}
    <path fill="none" stroke="#5c1d36" stroke-width="2" stroke-linecap="round" d="M27 39Q32 43 37 39" />
    <circle cx="20" cy="17" r="2.5" fill="#e58fad" /><circle cx="45" cy="18" r="2" fill="#e58fad" />
  {:else if cara.avatar === "leon"}
    <path
      fill="#a4521f"
      d="M32 5L40 10L49 10L53 19L60 26L57 35L58 45L49 50L43 58L32 57L21 58L15 50L6 45L7 35L4 26L11 19L15 10L24 10Z"
    />
    <circle cx="32" cy="33" r="18" fill="#eeb65c" />
    <ellipse cx="32" cy="41" rx="9" ry="7" fill="#fff1d6" />
    {@render ojos(8, 30)}
    <path fill="#6b2f16" d="M27.5 36H36.5L32 41Z" />
    <path fill="none" stroke="#6b2f16" stroke-width="1.8" stroke-linecap="round" d="M32 41V43M27 44Q32 48 37 44" />
  {:else}
    <path stroke="#dfe5f2" stroke-width="3" d="M32 16V8" /><circle cx="32" cy="7" r="4" fill="#ffd98a" />
    <rect x="6" y="28" width="52" height="14" rx="5" fill="#76819e" />
    <rect x="12" y="15" width="40" height="40" rx="9" fill="#c3cbdd" />
    <rect x="17" y="23" width="30" height="15" rx="7" fill="#1f2a4a" />
    <circle cx="25" cy="30.5" r="4" fill="#8be9ff" /><circle cx="39" cy="30.5" r="4" fill="#8be9ff" />
    <path stroke="#1f2a4a" stroke-width="2.4" stroke-linecap="round" d="M23 46H41M28 43.5V48.5M36 43.5V48.5" />
  {/if}
</svg>
