/* Rowland Plumbing content: business details, services, job templates and the sample data set.
   Business text comes from rowlandplumbing.com. Sample customers, jobs and stock are made up. */
window.RP_CONTENT = {
  business: {
    company: 'Rowland Plumbing',
    owner: 'Mike Rowland',
    phone: '1 (717) 577-6929',
    web: 'https://www.rowlandplumbing.com/',
    area: 'Seminole County, Florida & surrounding cities',
    tagline: 'Reliable plumbing solutions for more than 37 years',
    about: 'At Rowland Plumbing, we’re committed to providing the best in professional plumbing services, backed by over 37 years of experience and more than 25 years in business. Fully licensed and insured, we proudly serve Seminole County, Florida, and surrounding cities with reliable, honest, and high-quality plumbing solutions. Known for our integrity, character, and workmanship, our goal is to build lifelong customers by getting the job done right, every time.',
    verse: 'Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight.',
    verseRef: 'Proverbs 3:5-6'
  },

  services: [
    ['Repairs & Installations', 'From leaks to fixture upgrades, we repair and replace plumbing components efficiently and correctly the first time.'],
    ['Toilets', 'Clogs, leaks, or full replacements. We’ll get your toilet working properly again.'],
    ['Faucets', 'Kitchen, lavatory, tubs and showers: drips and leaks add up. We repair or install faucets that look great and work flawlessly.'],
    ['Outdoor Hose Bibs & Expansion Tanks', 'We fix and install exterior spigots and ensure your plumbing system maintains safe water pressure.'],
    ['Garbage Disposals', 'We replace garbage disposals to keep your kitchen running smoothly and quietly.'],
    ['Water & Drain Lines', 'We clear blockages and repair or replace drain lines and water lines to keep everything flowing the way it should.'],
    ['Water Heaters & Tankless Systems', 'We install and repair tank and tankless water heaters and provide yearly flushing to prevent corrosion and leaks.'],
    ['Whole-House Repiping', 'Old or corroded pipes? We specialize in complete water line repiping for lasting reliability.'],
    ['Water Softener Installation', 'We install high-quality water softeners to protect your pipes, improve water quality, and extend the lifespan of your appliances.'],
    ['Water Treatment Systems', 'We install whole house water treatment systems to improve water quality and to protect your plumbing.']
  ],

  /* Job templates: tasks are [name, difficulty (e/m/h), estimated hours]; mats are [price-book name, size, qty]. */
  templates: {
    'Water heater replacement (gas tank)': {
      tasks: [['Shut off gas and water, drain old tank', 'e', 0.75], ['Disconnect and remove old heater', 'm', 1], ['Set new heater on new drain pan', 'm', 0.75], ['Connect water lines and expansion tank', 'm', 1], ['Connect gas with sediment trap, leak test', 'm', 1], ['Connect vent and T&P discharge line', 'm', 0.75], ['Fill tank, purge air, light and test', 'e', 0.5], ['Haul away old unit and clean up', 'e', 0.5]],
      mats: [['Gas water heater, atmospheric vent', '50 gal', 1], ['Thermal expansion tank', '2 gal', 1], ['Water heater drain pan', '24 in', 1], ['Water heater flex connector, corrugated', '3/4 x 18 in', 2], ['Gas appliance flex connector', '1/2 x 24 in', 1], ['Sediment trap (drip leg) kit', '1/2', 1], ['PTFE tape, yellow (gas)', '1/2 in x 260 in', 1]]
    },
    'Water heater replacement (electric)': {
      tasks: [['Shut off breaker and water, drain old tank', 'e', 0.75], ['Disconnect wiring and remove old heater', 'm', 1], ['Set new heater on new drain pan', 'm', 0.75], ['Connect water lines and expansion tank', 'm', 1], ['Reconnect wiring and T&P discharge line', 'm', 0.75], ['Fill tank fully, purge air, restore power and test', 'e', 0.5], ['Haul away old unit and clean up', 'e', 0.5]],
      mats: [['Electric water heater', '50 gal', 1], ['Thermal expansion tank', '2 gal', 1], ['Water heater drain pan', '24 in', 1], ['Water heater flex connector, corrugated', '3/4 x 18 in', 2]]
    },
    'Tankless water heater install': {
      tasks: [['Shut off utilities, remove old heater', 'm', 1.5], ['Mount tankless unit', 'm', 1], ['Install isolation valve kit and water lines', 'm', 1.5], ['Size and connect gas line, leak test', 'h', 2.5], ['Run venting and condensate drain', 'h', 2], ['Power up, purge air, set temperature', 'e', 0.5], ['Test at fixtures, show customer the controls', 'e', 0.5]],
      mats: [['Gas tankless, indoor condensing 199k BTU', '', 1], ['Tankless isolation valve kit', '3/4', 1], ['Condensate neutralizer kit', '', 1], ['PTFE tape, yellow (gas)', '1/2 in x 260 in', 1]]
    },
    'Water heater flush (yearly service)': {
      tasks: [['Shut off power or gas and cold supply', 'e', 0.25], ['Connect hose, drain and flush sediment', 'e', 0.75], ['Check anode rod, T&P valve and connections', 'm', 0.5], ['Refill, purge air, relight or restore power', 'e', 0.25], ['Check for leaks and note tank condition', 'e', 0.25]],
      mats: []
    },
    'Toilet replacement': {
      tasks: [['Shut off and drain, remove old toilet', 'e', 0.5], ['Inspect and repair closet flange', 'm', 0.75], ['Set toilet with new wax ring and bolts', 'm', 0.75], ['New supply line and angle stop', 'e', 0.5], ['Test flush, check for leaks, caulk base', 'e', 0.5]],
      mats: [['Two-piece toilet, elongated, 1.28 gpf', '', 1], ['Toilet wax ring', 'with horn', 1], ['Closet bolts with caps', '', 1], ['Toilet supply line (3/8 comp x 7/8 BC)', '12 in', 1], ['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 1]]
    },
    'Toilet repair (tank rebuild)': {
      tasks: [['Shut off, drain tank and diagnose', 'e', 0.25], ['Replace fill valve and flapper', 'e', 0.5], ['Replace supply line if worn', 'e', 0.25], ['Set water level, dye test for leaks', 'e', 0.25]],
      mats: [['Fill valve (universal)', '', 1], ['Toilet flapper', '2 in', 1], ['Toilet supply line (3/8 comp x 7/8 BC)', '12 in', 1]]
    },
    'Faucet replacement': {
      tasks: [['Shut off supplies, remove old faucet', 'e', 0.5], ['Install new faucet and supply lines', 'm', 1], ['Reconnect drain or pop-up', 'e', 0.5], ['Flush lines, test for leaks', 'e', 0.25]],
      mats: [['Kitchen faucet, pull-down', '', 1], ['Faucet supply line (3/8 comp x 1/2 FIP)', '20 in', 2], ['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 2]]
    },
    'Garbage disposal replacement': {
      tasks: [['Disconnect power and drain, remove old disposal', 'e', 0.5], ['Mount new disposal with cord kit', 'm', 0.75], ['Reconnect trap and dishwasher drain', 'e', 0.5], ['Run water, test for leaks and noise', 'e', 0.25]],
      mats: [['Garbage disposal', '1/2 hp', 1], ['Disposal power cord kit', '', 1], ['P-trap kit, PVC', '1-1/2', 1], ["Plumber's putty", '14 oz', 1]]
    },
    'Hose bib replacement': {
      tasks: [['Shut off water, remove old hose bib', 'e', 0.5], ['Install new hose bib with vacuum breaker', 'm', 0.75], ['Restore water, test for leaks at the wall', 'e', 0.25]],
      mats: [['Hose bib, standard', '1/2', 1], ['Hose bib vacuum breaker', '', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Expansion tank install': {
      tasks: [['Check house pressure and tank pre-charge', 'e', 0.25], ['Shut off, drain down and cut in tee', 'm', 0.75], ['Mount and connect expansion tank', 'm', 0.5], ['Restore water, purge air, check for leaks', 'e', 0.25]],
      mats: [['Thermal expansion tank', '2 gal', 1], ['Copper tee', '3/4', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Drain clearing and camera': {
      tasks: [['Locate and open cleanout', 'e', 0.5], ['Cable or jet the line', 'm', 1.5], ['Camera inspection, record findings', 'm', 1], ['Flow test, clean up, review with customer', 'e', 0.5]],
      mats: []
    },
    'Shower valve replacement': {
      tasks: [['Shut off water, open wall or access panel', 'm', 1], ['Cut out old valve', 'm', 0.75], ['Install new pressure-balance valve', 'h', 1.5], ['Pressure test, set temperature limit stop', 'e', 0.5], ['Install trim, seal and clean up', 'e', 0.5]],
      mats: [['Shower valve rough-in, pressure balance', '', 1], ['Tub & shower trim kit', '', 1], ['PEX crimp coupling', '1/2', 2], ['PEX copper crimp rings, 25 pk', '1/2', 1]]
    },
    'Bathroom rough-in': {
      tasks: [['Lay out and mark fixture locations', 'e', 1], ['Bore and notch framing, install nail plates', 'm', 2], ['Run drain and vent lines', 'h', 5], ['Run PEX supply lines and stub-outs', 'm', 3], ['Set tub and shower valve', 'm', 1.5], ['Pressure test supply lines', 'e', 0.5], ['Water or air test on drains and vents', 'm', 1], ['Rough-in inspection walkthrough', 'e', 1]],
      mats: [['PVC Sch 40 DWV foam core, 10 ft', '2', 4], ['PVC Sch 40 DWV foam core, 10 ft', '3', 2], ['DWV sanitary tee', '2', 3], ['DWV long sweep 1/4 bend', '2', 4], ['DWV wye', '3', 1], ['Closet flange, PVC with steel ring', '4x3', 1], ['PEX-B tubing, red (hot)', '1/2', 60], ['PEX-B tubing, blue (cold)', '1/2', 60], ['PEX crimp 90° elbow', '1/2', 12], ['PEX crimp tee', '1/2', 6], ['PEX copper crimp rings, 25 pk', '1/2', 2], ['PEX copper stub-out, 6 in', '1/2', 5], ['Shower valve rough-in, pressure balance', '', 1], ['Nail protector plate', '1-1/2 x 3 in', 10], ['PVC primer, purple', '16 oz', 1], ['PVC cement, medium-body clear', '16 oz', 1]]
    },
    'Whole-house repipe (PEX)': {
      tasks: [['Walk the house, plan routes and wall openings', 'm', 2], ['Shut off water, cut access openings', 'm', 3], ['Run new PEX trunk and branch lines', 'h', 10], ['Connect fixtures and stub-outs', 'h', 6], ['Pressure test and inspection', 'm', 2], ['Remove old pipe where reachable', 'm', 3], ['Clean up, ready for patching', 'e', 2]],
      mats: [['PEX-B coil, 100 ft', '3/4', 2], ['PEX-B coil, 100 ft', '1/2', 4], ['PEX crimp 90° elbow', '1/2', 30], ['PEX crimp tee', '1/2', 20], ['PEX crimp tee', '3/4', 10], ['PEX copper crimp rings, 25 pk', '1/2', 6], ['PEX copper crimp rings, 25 pk', '3/4', 2], ['PEX copper stub-out, 6 in', '1/2', 12], ['Angle stop, 1/4-turn (1/2 PEX x 3/8 comp)', '', 10], ['PEX tubing clip, 25 pk', '1/2', 4], ['Main shutoff ball valve with drain', '3/4', 1]]
    },
    'Water softener install': {
      tasks: [['Pick location, shut off main', 'e', 0.5], ['Cut in bypass and connect softener', 'h', 2.5], ['Run drain line with air gap, set brine tank', 'm', 1], ['Program, fill and run a regeneration', 'e', 0.75], ['Test hardness, walk customer through salt and settings', 'e', 0.5]],
      mats: [['Water softener, 48,000 grain', '', 1], ['Softener bypass valve', '', 1], ['PEX-B tubing, blue (cold)', '3/4', 20], ['PEX crimp 90° elbow', '3/4', 4], ['Ball valve, PEX crimp', '3/4', 2], ['PEX copper crimp rings, 25 pk', '3/4', 1]]
    },
    'Water treatment system install': {
      tasks: [['Pick location near the main, shut off water', 'e', 0.5], ['Cut in bypass loop with shutoffs', 'h', 2], ['Mount filter housings and connect', 'm', 1.5], ['Flush system, check for leaks', 'e', 0.5], ['Label valves, show customer cartridge changes', 'e', 0.25]],
      mats: [['Whole-house filter housing', '1 in', 1], ['Whole-house sediment cartridge, 2 pk', '', 1], ['Ball valve, PEX crimp', '3/4', 3], ['PEX-B tubing, blue (cold)', '3/4', 10], ['PEX copper crimp rings, 25 pk', '3/4', 1]]
    }
  },

  /* Sample data so the app opens mid-use. h supplies helpers from app.js. */
  sample(h) {
    const T = this.templates;
    const MAIN = 'loc-main', JOHN = 'loc-john', GARAGE = 'loc-garage';
    const locs = [
      { id: MAIN, name: 'Main Truck', type: 'truck', note: 'Mike’s service truck', ts: 1 },
      { id: JOHN, name: 'John’s Truck', type: 'truck', note: 'John’s van', ts: 2 },
      { id: GARAGE, name: 'Home Garage', type: 'garage', note: 'Overflow stock and large items', ts: 3 }
    ];
    let n = 0;
    const stock = (loc, name, size, qty, min, bin, len) => {
      const c = h.catalogItem(name) || {};
      return { id: 'itm-' + (++n), loc, name, size, qty, min: min || 0, bin: bin || '', len: len || 0, unit: c.u || 'ea', cat: c.cat || 'Other', sub: c.sub || '', cost: h.priceOf(name, size) };
    };
    const items = [
      stock(MAIN, 'PEX-B tubing, red (hot)', '1/2', 85, 25, 'Roof rack'),
      stock(MAIN, 'PEX-B tubing, blue (cold)', '1/2', 40, 25, 'Roof rack'),
      stock(MAIN, 'PEX crimp 90° elbow', '1/2', 22, 10, 'Bin A1'),
      stock(MAIN, 'PEX crimp tee', '1/2', 6, 8, 'Bin A1'),
      stock(MAIN, 'PEX crimp coupling', '1/2', 14, 6, 'Bin A1'),
      stock(MAIN, 'PEX copper crimp rings, 25 pk', '1/2', 3, 2, 'Bin A2'),
      stock(MAIN, 'Copper 90° elbow', '3/4', 12, 6, 'Bin B1'),
      stock(MAIN, 'Copper coupling (with stop)', '3/4', 4, 6, 'Bin B1'),
      stock(MAIN, 'Ball valve, full port, sweat', '3/4', 3, 2, 'Drawer 2'),
      stock(MAIN, 'Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 5, 4, 'Drawer 1'),
      stock(MAIN, 'Toilet supply line (3/8 comp x 7/8 BC)', '12 in', 6, 4, 'Drawer 1'),
      stock(MAIN, 'Faucet supply line (3/8 comp x 1/2 FIP)', '20 in', 6, 4, 'Drawer 1'),
      stock(MAIN, 'PVC primer, purple', '16 oz', 2, 1, 'Shelf C'),
      stock(MAIN, 'PVC cement, medium-body clear', '16 oz', 2, 1, 'Shelf C'),
      stock(MAIN, 'PTFE tape, white (water)', '1/2 in x 520 in', 9, 5, 'Drawer 3'),
      stock(MAIN, 'PTFE tape, yellow (gas)', '1/2 in x 260 in', 1, 2, 'Drawer 3'),
      stock(MAIN, 'Lead-free solder, 1 lb', '', 2, 1, 'Drawer 3'),
      stock(MAIN, 'Toilet wax ring', 'with horn', 3, 2, 'Shelf C'),
      stock(MAIN, 'Thermal expansion tank', '2 gal', 1, 0, 'Floor'),
      stock(MAIN, 'Water heater flex connector, corrugated', '3/4 x 18 in', 4, 2, 'Drawer 2'),
      stock(MAIN, 'Water heater drain pan', '24 in', 1, 0, 'Floor'),
      stock(JOHN, 'PEX-B tubing, blue (cold)', '1/2', 60, 25, 'Rack'),
      stock(JOHN, 'PEX crimp 90° elbow', '1/2', 9, 10, 'Bin 1'),
      stock(JOHN, 'P-trap kit, PVC', '1-1/2', 3, 2, 'Bin 4'),
      stock(JOHN, 'Fill valve (universal)', '', 3, 2, 'Bin 5'),
      stock(JOHN, 'Toilet flapper', '2 in', 4, 2, 'Bin 5'),
      stock(JOHN, "Plumber's putty", '14 oz', 2, 1, 'Shelf'),
      stock(GARAGE, 'Gas water heater, atmospheric vent', '50 gal', 1, 0, 'Bay 1'),
      stock(GARAGE, 'PVC Sch 40 DWV foam core, 10 ft', '2', 6, 4, 'Pipe rack', 10),
      stock(GARAGE, 'PVC Sch 40 DWV foam core, 10 ft', '3', 4, 2, 'Pipe rack', 10),
      stock(GARAGE, 'DWV sanitary tee', '2', 3, 4, 'Shelf 2'),
      stock(GARAGE, 'DWV long sweep 1/4 bend', '2', 5, 4, 'Shelf 2'),
      stock(GARAGE, 'DWV wye', '3', 2, 1, 'Shelf 2'),
      stock(GARAGE, 'Closet flange, PVC with steel ring', '4x3', 2, 1, 'Shelf 2'),
      stock(GARAGE, 'PEX-B coil, 100 ft', '3/4', 1, 0, 'Shelf 1', 100)
    ];

    let t = 0, m = 0, l = 0;
    const tasks = (list, doneCount) => list.map(([name, diff, hrs], i) => ({ id: 't' + (++t), name, diff, hrs, done: i < doneCount }));
    const mats = (list, usedCount) => list.map(([name, size, qty], i) => ({ id: 'm' + (++m), name, size, qty, unit: (h.catalogItem(name) || {}).u || 'ea', used: i < (usedCount || 0) }));
    const lines = list => list.map(([name, size, qty]) => ({ id: 'l' + (++l), name, size, qty, unit: (h.catalogItem(name) || {}).u || 'ea', price: h.priceOf(name, size) }));

    const heater = T['Water heater replacement (gas tank)'];
    const rough = T['Bathroom rough-in'];
    const disposal = T['Garbage disposal replacement'];
    const drain = T['Drain clearing and camera'];
    const bibMats = [['Hose bib, standard', '1/2', 2], ['Hose bib vacuum breaker', '', 2], ['Thermal expansion tank', '2 gal', 1]];

    const jobs = [
      { id: 'job-heater', ts: 1, title: 'Water heater swap, 50 gal gas', customer: 'Sarah Bennett', phone: '(407) 555-0142', address: '418 Oak Ridge Dr, Sanford, FL 32771',
        desc: 'Old 40 gal tank is leaking at the base. Replace with a 50 gal gas unit, add an expansion tank and new drain pan. Haul away the old heater.',
        status: 'active', start: h.at(0, 8), end: h.at(0, 14), crew: ['Mike', 'Luis'], loc: MAIN, tasks: tasks(heater.tasks, 4), mats: mats(heater.mats) },
      { id: 'job-bath', ts: 2, title: 'Upstairs bath rough-in', customer: 'Dan and Amy Hendricks', phone: '(407) 555-0188', address: '2207 Lakeview Ct, Lake Mary, FL 32746',
        desc: 'Bathroom remodel: new alcove tub and shower, vanity and toilet. Rough in drains, vents and PEX supplies ahead of the inspection.',
        status: 'scheduled', start: h.at(1, 7, 30), end: h.at(2, 16), crew: ['Mike', 'John'], loc: MAIN, tasks: tasks(rough.tasks, 0), mats: mats(rough.mats) },
      { id: 'job-disposal', ts: 3, title: 'Kitchen sink leak and disposal', customer: 'Tom Alvarez', phone: '(321) 555-0119', address: '96 Wekiva Pointe Cir, Sanford, FL 32771',
        desc: 'Leak under the sink at the slip joints and a seized disposal. Replace the disposal and the P-trap.',
        status: 'scheduled', start: h.at(2, 10), end: h.at(2, 12), crew: ['John'], loc: JOHN, tasks: tasks(disposal.tasks, 0), mats: mats(disposal.mats) },
      { id: 'job-drain', ts: 4, title: 'Main line backup with camera', customer: 'Priya Nair', phone: '(407) 555-0177', address: '1450 Alafaya Woods Blvd, Oviedo, FL 32765',
        desc: 'Recurring backup in the main. Line cleared; camera shows roots at 42 ft. On hold until the customer approves a spot repair.',
        status: 'hold', start: h.at(-3, 9), end: h.at(-3, 12), crew: ['Luis'], loc: JOHN, tasks: tasks(drain.tasks, 3), mats: [] },
      { id: 'job-bibs', ts: 5, title: 'Hose bibs and expansion tank', customer: 'Walt Jennings', phone: '(407) 555-0130', address: '800 Mellonville Ave, Sanford, FL 32771',
        desc: 'Replace two leaking hose bibs and add a thermal expansion tank on the water heater.',
        status: 'done', start: h.at(-8, 9), end: h.at(-8, 13), crew: ['Mike'], loc: MAIN,
        tasks: tasks([['Replace front hose bib', 'e', 0.75], ['Replace rear hose bib', 'e', 0.75], ['Install expansion tank and set pressure', 'm', 1], ['Test and clean up', 'e', 0.25]], 4), mats: mats(bibMats, 3) }
    ];

    const invoices = [
      { id: 'inv-1043', ts: 4, num: '1043', jobId: 'job-heater', date: h.today(), due: h.addDays(14), status: 'unpaid', hours: 6.25, rate: 125, notes: 'Includes haul-away of the old unit.', lines: lines(heater.mats) },
      { id: 'inv-draft', ts: 3, num: '', jobId: 'job-bath', date: h.today(), due: h.addDays(30), status: 'draft', hours: 15, rate: 125, notes: 'Rough-in only. Finish trim is billed separately.', lines: lines(rough.mats) },
      { id: 'inv-1041', ts: 2, num: '1041', jobId: 'job-drain', date: h.addDays(-3), due: h.addDays(-1), status: 'unpaid', hours: 3, rate: 125, notes: 'Camera footage sent to the customer.', lines: [] },
      { id: 'inv-1040', ts: 1, num: '1040', jobId: 'job-bibs', date: h.addDays(-8), due: h.addDays(-8), status: 'paid', paidOn: h.addDays(-6), hours: 2.75, rate: 125, notes: '', lines: lines(bibMats) }
    ];

    invoices[0].payments = [{ id: 'p1', amount: 500, date: h.today(), method: 'Check', note: 'Deposit, check 2217' }];
    invoices[0].fees = [{ id: 'f1', name: 'Haul-away and disposal', amount: 45 }];
    invoices.push({ id: 'inv-quote', ts: 5, num: 'Q-104', jobId: 'job-drain', date: h.addDays(-2), due: h.addDays(28), status: 'quote', hours: 5, rate: 125,
      notes: 'Spot repair of the main line at 42 ft: dig down, cut out the root-damaged section, replace it with new PVC and add a cleanout.',
      lines: lines([['PVC Sch 40 DWV foam core, 10 ft', '3', 1], ['DWV wye', '3', 1], ['PVC primer, purple', '16 oz', 1], ['PVC cement, medium-body clear', '16 oz', 1]]) });
    const notes = { 'job-drain': 'Prefers a text before we head over. Cleanout is on the left side of the house.', 'job-bibs': 'Gate code 2418. Friendly dog in the back yard.' };
    const customers = jobs.map((j, i) => ({ id: 'cus-' + (i + 1), ts: i + 1, name: j.customer, phone: j.phone, email: '', address: j.address, notes: notes[j.id] || '' }));
    jobs.forEach((j, i) => { j.customerId = 'cus-' + (i + 1); });
    Object.assign(jobs[4], { doneOn: h.addDays(-8), receipts: [{ id: 'r1', vendor: 'Home Depot', amount: 98.42, date: h.addDays(-8), note: 'Hose bibs, vacuum breakers, expansion tank', photo: '' }] });

    const flat = [['Service call and diagnosis', 89, 'Credited toward the repair'], ['Replace toilet, customer supplied', 185, 'Includes wax ring, supply line and haul-away'], ['Clear a main line through the cleanout', 225, 'Up to 100 ft']].map(([name, price, note], i) => ({ id: 'flat-' + (i + 1), ts: i + 1, name, price, note }));
    const equip = [{ id: 'eq-1', ts: 1, custKey: 'walt jennings', customer: 'Walt Jennings', address: jobs[4].address, kind: 'Water heater', brand: 'Rheem', model: 'XG50T06EC38U1', serial: 'Q472312345', installed: h.addDays(-700), warranty: h.addDays(1490), notes: 'Garage, natural gas. Expansion tank added on our last visit.', photo: '' }];
    return { jobs, invoices, locs, items, customers, flat, equip };
  }
};
