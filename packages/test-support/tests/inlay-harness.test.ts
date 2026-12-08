// @vitest-environment jsdom
import { afterEach, describe, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import { Harness, testId } from '@harnessed-ts/core'
import '@harnessed-ts/should/register'
import { InlayHarness } from '../src/index.ts'

/** A harness as a component work item writes one: a subclass with its own host. */
@Harness({ host: testId('poll') })
class PollHarness extends InlayHarness {}

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

describe('InlayHarness', () => {
  afterEach(() => show(''))

  it('reads the state and the text of the host of a subclass', async () => {
    show('<section data-testid="poll" data-state="open"> Lunch: 3 votes </section>')
    const poll = new PollHarness(dom())
    await poll.state.should.equal('open')
    await poll.text.should.equal('Lunch: 3 votes')
  })

  it('gives null for a host with no state', async () => {
    show('<section data-testid="poll">Lunch</section>')
    await new PollHarness(dom()).state.should.be.null()
  })

  it('reads any host with `at`, and is absent when the host is not there', async () => {
    show('<ul data-testid="outline" data-state="editing">Plan</ul>')
    const outline = InlayHarness.at(dom(), testId('outline'))
    await outline.state.should.equal('editing')
    await InlayHarness.at(dom(), testId('board')).should.be.absent()
  })

  it('finds its own host by default', async () => {
    show('<div data-testid="inlay" data-state="ready">Inlay</div>')
    await new InlayHarness(dom()).state.should.equal('ready')
  })
})
