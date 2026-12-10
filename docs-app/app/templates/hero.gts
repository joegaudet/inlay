import { HeroBoardDemo } from '../components/demo/rich.gts'
import '../components/demo/hero.css'

/**
 * The live demo of the landing page (docs/site/index.html loads it in a frame): the board of Ana
 * and Ben, which sync in the page with no network. The application template shows no guide
 * chrome on this route.
 */
<template>
  <main class='hero-demo'>
    <h1 class='hero-demo-title'>The live demo of Inlay</h1>
    <h2 class='hero-demo-title'>Ana and Ben move the cards of one board</h2>
    <HeroBoardDemo />
  </main>
</template>
