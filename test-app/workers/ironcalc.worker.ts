// The IronCalc formula engine of a sheet, in a module worker. It is outside `app/`, so the app
// build does not load it on the page.
import { createIronCalcEngine, serveEngine } from '@ember-lattice/formula-ironcalc'

serveEngine(self, () => createIronCalcEngine())
