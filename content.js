/* Rowland Plumbing content: business details, services and job templates.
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

  /* Standard services. tasks: [name, difficulty (e/m/h), hours]. mats: [price-book name, size, qty]. Price = hours x shop rate + materials, rounded to $5.
     Names are Title Case. Grouped: Water Heaters, Toilets, Faucets & Fixtures, Valves & Pressure, Drains, Water Lines & Re-Pipe, Water Quality, Appliances, General. */
  templates: {
    /* Water Heaters */
    'Water Heater Install (Gas Tank)': {
      tasks: [['Pull permit, confirm size and venting', 'e', 0.5], ['Shut off gas and water, drain old tank', 'e', 0.75], ['Disconnect and remove old heater, haul away', 'm', 1], ['Set new heater in new drain pan', 'm', 0.75], ['Connect water lines and expansion tank', 'm', 1], ['Connect gas with sediment trap, leak test', 'm', 0.75], ['Connect vent, T&P discharge, check draft', 'm', 0.5], ['Fill, purge air, light and set temperature', 'e', 0.5]],
      mats: [['Gas water heater, atmospheric vent', '50 gal', 1], ['Thermal expansion tank', '2 gal', 1], ['Water heater drain pan', '24 in', 1], ['Water heater flex connector, corrugated', '3/4 x 18 in', 2], ['Gas appliance flex connector', '1/2 x 24 in', 1], ['Sediment trap (drip leg) kit', '1/2', 1], ['Gas-rated thread sealant', '4 oz', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Water Heater Install (Electric Tank)': {
      tasks: [['Pull permit, confirm size and breaker', 'e', 0.5], ['Shut off breaker and water, drain old tank', 'e', 0.75], ['Disconnect wiring, remove old heater, haul away', 'm', 1], ['Set new heater in new drain pan', 'm', 0.75], ['Connect water lines and expansion tank', 'm', 1], ['Connect T&P discharge and wiring', 'm', 0.5], ['Fill tank fully before power, set temperature', 'e', 0.5]],
      mats: [['Electric water heater', '50 gal', 1], ['Thermal expansion tank', '2 gal', 1], ['Water heater drain pan', '24 in', 1], ['Water heater flex connector, corrugated', '3/4 x 18 in', 2], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Tankless Water Heater Install': {
      tasks: [['Pull permit, size gas line and venting', 'm', 1], ['Shut off utilities, remove old heater, haul away', 'm', 1.5], ['Mount tankless unit', 'm', 1], ['Install isolation valve kit and water lines', 'm', 1.5], ['Upsize and connect gas line, leak test', 'h', 2.5], ['Run venting and condensate drain', 'h', 2], ['Program, flow test, show customer', 'e', 0.5]],
      mats: [['Gas tankless, indoor condensing 199k BTU', '', 1], ['Tankless isolation valve kit', '3/4', 1], ['Condensate neutralizer kit', '', 1], ['CSST gas tubing', '3/4', 25], ['CSST straight fitting', '3/4', 2], ['CSST bonding clamp', '', 1], ['Gas ball valve, threaded', '3/4', 1], ['Sediment trap (drip leg) kit', '3/4', 1], ['Gas-rated thread sealant', '4 oz', 1]]
    },
    'Water Heater Repair (Element and Thermostat)': {
      tasks: [['Diagnose with meter, confirm failed part', 'm', 0.5], ['Shut off breaker and water, drain below element', 'e', 0.5], ['Replace element and thermostat', 'm', 0.75], ['Refill, restore power, test temperature', 'e', 0.25]],
      mats: [['Heating element, screw-in', '4500 W', 1], ['Upper thermostat with ECO', '', 1], ['Lower thermostat', '', 1]]
    },
    'Water Heater Flush': {
      tasks: [['Shut off power or gas and cold supply', 'e', 0.25], ['Connect hose, drain and flush sediment', 'e', 0.75], ['Check anode rod, T&P valve and connections', 'm', 0.5], ['Refill, purge air, relight or restore power', 'e', 0.25]],
      mats: []
    },
    'Tankless Water Heater Descale': {
      tasks: [['Shut off unit, close isolation valves', 'e', 0.25], ['Connect pump and run descaling solution', 'e', 1], ['Flush with clean water, clean inlet filter', 'e', 0.25], ['Restore, check error codes and flow', 'e', 0.25]],
      mats: [['Tankless descaling kit', '', 1]]
    },
    'Anode Rod Replace': {
      tasks: [['Shut off water and power or gas, relieve pressure', 'e', 0.25], ['Remove old anode rod', 'm', 0.5], ['Install new rod with thread sealant', 'e', 0.25], ['Refill, restore, check for leaks', 'e', 0.25]],
      mats: [['Anode rod, magnesium', '44 in', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    /* Toilets */
    'Toilet Install': {
      tasks: [['Shut off and drain, remove old toilet, haul away', 'e', 0.5], ['Inspect and repair closet flange', 'm', 0.5], ['Set toilet with new wax ring and bolts', 'm', 0.75], ['New supply line and angle stop', 'e', 0.5], ['Test flush, check for leaks, caulk base', 'e', 0.25]],
      mats: [['Two-piece toilet, elongated, 1.28 gpf', '', 1], ['Toilet wax ring', 'with horn', 1], ['Closet bolts with caps', '', 1], ['Toilet supply line (3/8 comp x 7/8 BC)', '12 in', 1], ['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 1], ['Kitchen & bath silicone, white', '', 1]]
    },
    'Toilet Repair (Tank Rebuild)': {
      tasks: [['Shut off, drain tank and diagnose', 'e', 0.25], ['Replace fill valve and flapper', 'e', 0.5], ['Replace supply line if worn', 'e', 0.25], ['Set water level, dye test for leaks', 'e', 0.25]],
      mats: [['Fill valve (universal)', '', 1], ['Toilet flapper', '2 in', 1], ['Toilet supply line (3/8 comp x 7/8 BC)', '12 in', 1]]
    },
    'Toilet Reset (New Wax Ring)': {
      tasks: [['Shut off, drain and pull toilet', 'e', 0.5], ['Clean flange, check for damage', 'e', 0.25], ['Reset with new wax ring and bolts', 'm', 0.5], ['Test flush, check for leaks, caulk base', 'e', 0.25]],
      mats: [['Toilet wax ring', 'extra thick', 1], ['Closet bolts with caps', '', 1], ['Kitchen & bath silicone, white', '', 1]]
    },
    'Toilet Unclog': {
      tasks: [['Plunge and auger the bowl', 'e', 0.5], ['Pull toilet and clear if needed', 'm', 0.5], ['Test several flushes', 'e', 0.25]],
      mats: [['Toilet wax ring', 'with horn', 1]]
    },
    /* Faucets & Fixtures */
    'Kitchen Faucet Install': {
      tasks: [['Shut off supplies, remove old faucet', 'e', 0.5], ['Install new faucet and supply lines', 'm', 0.75], ['New angle stops if worn', 'e', 0.5], ['Flush lines, test for leaks', 'e', 0.25]],
      mats: [['Kitchen faucet, pull-down', '', 1], ['Faucet supply line (3/8 comp x 1/2 FIP)', '20 in', 2], ['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 2], ["Plumber's putty", '14 oz', 1]]
    },
    'Bathroom Faucet Install': {
      tasks: [['Shut off supplies, remove old faucet and drain', 'e', 0.5], ['Install new faucet and pop-up drain', 'm', 0.75], ['New supply lines and angle stops', 'e', 0.5], ['Flush lines, test for leaks', 'e', 0.25]],
      mats: [['Lavatory faucet, 4 in centerset', '', 1], ['Pop-up drain with overflow', '', 1], ['Faucet supply line (3/8 comp x 1/2 FIP)', '20 in', 2], ['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 2], ["Plumber's putty", '14 oz', 1]]
    },
    'Faucet Repair (Cartridge)': {
      tasks: [['Shut off water, take apart faucet', 'e', 0.25], ['Replace cartridge and O-rings', 'm', 0.5], ['Clean aerator, test for drips and leaks', 'e', 0.25]],
      mats: [['Single-handle cartridge (Moen 1225 type)', '', 1], ['Faucet aerator', '', 1]]
    },
    'Shower Valve Replace': {
      tasks: [['Shut off water, open wall or access panel', 'm', 1], ['Cut out old valve', 'm', 0.75], ['Install new pressure-balance valve', 'h', 1.5], ['Pressure test, set temperature limit stop', 'e', 0.5], ['Install trim, seal and clean up', 'e', 0.5]],
      mats: [['Shower valve rough-in, pressure balance', '', 1], ['Tub & shower trim kit', '', 1], ['PEX crimp coupling', '1/2', 4], ['PEX crimp sweat adapter', '1/2', 2], ['PEX copper crimp rings, 25 pk', '1/2', 1], ['100% silicone sealant, clear', '', 1]]
    },
    'Shower Cartridge Replace': {
      tasks: [['Shut off water, remove trim', 'e', 0.25], ['Pull old cartridge, clean valve body', 'm', 0.5], ['Install new cartridge, set limit stop', 'e', 0.25], ['Reinstall trim, test hot and cold', 'e', 0.25]],
      mats: [['Pressure-balance cartridge (Moen 1222 type)', '', 1]]
    },
    'Tub Spout and Showerhead Replace': {
      tasks: [['Remove old spout and showerhead', 'e', 0.25], ['Install new spout, arm and showerhead', 'e', 0.5], ['Seal and test for leaks', 'e', 0.25]],
      mats: [['Tub spout', 'diverter', 1], ['Shower arm & flange', '6 in', 1], ['Showerhead, 1.8 gpm', '', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1], ['100% silicone sealant, clear', '', 1]]
    },
    'Garbage Disposal Install': {
      tasks: [['Disconnect power and drain, remove old disposal', 'e', 0.5], ['Mount new disposal with cord kit', 'm', 0.75], ['Reconnect trap and dishwasher drain', 'e', 0.5], ['Run water, test for leaks and noise', 'e', 0.25]],
      mats: [['Garbage disposal', '1/2 hp', 1], ['Disposal power cord kit', '', 1], ['P-trap kit, PVC', '1-1/2', 1], ["Plumber's putty", '14 oz', 1]]
    },
    'Kitchen Sink Drain Replace': {
      tasks: [['Remove old trap and tailpieces', 'e', 0.25], ['Install new basket strainers', 'm', 0.5], ['Install continuous waste and P-trap', 'm', 0.5], ['Fill both bowls, test for leaks', 'e', 0.25]],
      mats: [['Basket strainer', '', 2], ['Continuous waste, end outlet', '1-1/2', 1], ['P-trap kit, PVC', '1-1/2', 1], ["Plumber's putty", '14 oz', 1]]
    },
    /* Valves & Pressure */
    'Hose Bib Replace': {
      tasks: [['Shut off water, remove old hose bib', 'e', 0.5], ['Install new hose bib with vacuum breaker', 'm', 0.5], ['Restore water, test for leaks at the wall', 'e', 0.25]],
      mats: [['Hose bib, standard', '1/2', 1], ['Hose bib vacuum breaker', '', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1], ['100% silicone sealant, clear', '', 1]]
    },
    'Expansion Tank Install': {
      tasks: [['Check house pressure and tank pre-charge', 'e', 0.25], ['Shut off, drain down and cut in tee', 'm', 0.75], ['Mount, strap and connect tank', 'm', 0.5], ['Restore water, purge air, check for leaks', 'e', 0.25]],
      mats: [['Thermal expansion tank', '2 gal', 1], ['Copper tee', '3/4', 1], ['Copper male adapter (MPT)', '3/4', 1], ["Plumber's tape (galvanized), 10 ft", '', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Pressure Reducing Valve Replace': {
      tasks: [['Test static pressure at hose bib', 'e', 0.25], ['Shut off main, cut out old PRV', 'm', 0.75], ['Install new PRV with unions', 'm', 1], ['Set to 60 psi, check expansion tank', 'e', 0.5]],
      mats: [['Pressure reducing valve (PRV)', '3/4', 1], ['Water pressure test gauge (hose thread)', '', 1], ['PTFE tape, white (water)', '1/2 in x 520 in', 1]]
    },
    'Main Shutoff Valve Replace': {
      tasks: [['Shut off water at the meter', 'e', 0.25], ['Cut out old valve', 'm', 0.5], ['Install new full-port ball valve', 'm', 0.75], ['Restore water, check for leaks', 'e', 0.25]],
      mats: [['Main shutoff ball valve with drain', '3/4', 1], ['Copper slip (repair) coupling', '3/4', 2], ['Lead-free solder, 1 lb', '', 1]]
    },
    'Angle Stop Replace': {
      tasks: [['Shut off water, cut off old stop', 'e', 0.25], ['Install new 1/4-turn stop and supply line', 'e', 0.5], ['Restore water, check for leaks', 'e', 0.25]],
      mats: [['Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)', '', 1], ['Faucet supply line (3/8 comp x 1/2 FIP)', '20 in', 1], ['Escutcheon, split flange chrome', '1/2 CTS', 1]]
    },
    /* Drains */
    'Drain Clearing (Sink, Tub or Shower)': {
      tasks: [['Pull trap or stopper, check for blockage', 'e', 0.25], ['Cable the line', 'm', 0.75], ['Reassemble, flow test', 'e', 0.25]],
      mats: [['Slip joint washer & nut pack', '1-1/2', 1]]
    },
    'Main Line Clearing and Camera': {
      tasks: [['Locate and open cleanout', 'e', 0.5], ['Cable or jet the main line', 'm', 1.5], ['Camera inspection, record findings', 'm', 1], ['Flow test, clean up, review with customer', 'e', 0.5]],
      mats: [['Cleanout plug, threaded', '4', 1]]
    },
    'Cleanout Install': {
      tasks: [['Locate line, dig and expose pipe', 'h', 2], ['Cut in wye and riser', 'm', 1], ['Install cleanout with plug, test', 'e', 0.5], ['Backfill and clean up', 'e', 0.5]],
      mats: [['DWV wye', '4', 1], ['PVC Sch 40 DWV solid, 10 ft', '4', 1], ['DWV cleanout adapter with plug', '4', 1], ['DWV long sweep 1/4 bend', '4', 1], ['Flexible rubber coupling (Fernco type)', '4', 2], ['PVC primer, purple', '8 oz', 1], ['PVC cement, heavy-body gray (large diameter)', '16 oz', 1]]
    },
    /* Water Lines & Re-Pipe */
    'Water Line Leak Repair': {
      tasks: [['Locate leak, shut off water', 'm', 0.75], ['Open access and cut out damaged section', 'm', 0.75], ['Repair with new pipe and couplings', 'm', 1], ['Restore water, test, leave access for drywall', 'e', 0.5]],
      mats: [['PEX-B stick, 10 ft', '1/2', 1], ['PEX crimp sweat adapter', '1/2', 2], ['PEX crimp coupling', '1/2', 2], ['PEX copper crimp rings, 25 pk', '1/2', 1], ['Push-fit slip repair coupling', '1/2', 1]]
    },
    'Whole House Re-Pipe (PEX)': {
      tasks: [['Pull permit, walk the house, plan routes', 'm', 2], ['Shut off water, cut access openings', 'm', 3], ['Run new PEX trunk and branch lines', 'h', 10], ['Connect fixtures with new stops and stub-outs', 'h', 6], ['Pressure test and inspection', 'm', 2], ['Restore water, flush, check every fixture', 'm', 2]],
      mats: [['PEX-B coil, 100 ft', '3/4', 2], ['PEX-B coil, 100 ft', '1/2', 4], ['PEX crimp 90° elbow', '1/2', 30], ['PEX crimp tee', '1/2', 20], ['PEX crimp tee', '3/4', 10], ['PEX crimp drop-ear elbow', '1/2', 10], ['PEX copper crimp rings, 25 pk', '1/2', 6], ['PEX copper crimp rings, 25 pk', '3/4', 2], ['Angle stop, 1/4-turn (1/2 PEX x 3/8 comp)', '', 12], ['Main shutoff ball valve with drain', '3/4', 1], ['PEX tubing clip, 25 pk', '1/2', 4], ['Nail protector plate', '1-1/2 x 3 in', 30]]
    },
    'Bathroom Rough-In': {
      tasks: [['Lay out and mark fixture locations', 'e', 1], ['Bore and notch framing, install nail plates', 'm', 2], ['Run drain and vent lines', 'h', 5], ['Run PEX supply lines and stub-outs', 'm', 3], ['Set tub or shower valve', 'm', 1.5], ['Pressure test, call for inspection', 'm', 1]],
      mats: [['PVC Sch 40 DWV foam core, 10 ft', '2', 4], ['PVC Sch 40 DWV foam core, 10 ft', '3', 2], ['DWV sanitary tee', '2', 3], ['DWV long sweep 1/4 bend', '2', 4], ['DWV wye', '3', 1], ['Closet flange, PVC with steel ring', '4x3', 1], ['PEX-B tubing, red (hot)', '1/2', 40], ['PEX-B tubing, blue (cold)', '1/2', 40], ['PEX copper crimp rings, 25 pk', '1/2', 2], ['Nail protector plate', '1-1/2 x 3 in', 12], ['PVC primer, purple', '8 oz', 1], ['PVC cement, medium-body clear', '8 oz', 1]]
    },
    /* Water Quality */
    'Water Softener Install': {
      tasks: [['Pick location, shut off main', 'e', 0.5], ['Cut in bypass and connect softener', 'h', 2.5], ['Run drain line with air gap, set brine tank', 'm', 1], ['Program, fill and run a regeneration', 'e', 0.75], ['Test hardness, show customer salt and settings', 'e', 0.25]],
      mats: [['Water softener, 48,000 grain', '', 1], ['Softener bypass valve', '', 1], ['PEX-B tubing, blue (cold)', '3/4', 20], ['PEX crimp 90° elbow', '3/4', 4], ['Ball valve, PEX crimp', '3/4', 2], ['PEX copper crimp rings, 25 pk', '3/4', 1]]
    },
    'Whole House Filter Install': {
      tasks: [['Pick location near the main, shut off water', 'e', 0.5], ['Cut in bypass loop with shutoffs', 'h', 2], ['Mount filter housing and connect', 'm', 1], ['Flush system, check for leaks', 'e', 0.5], ['Label valves, show customer cartridge changes', 'e', 0.25]],
      mats: [['Whole-house filter housing', '1 in', 1], ['Whole-house sediment cartridge, 2 pk', '', 1], ['Ball valve, PEX crimp', '3/4', 3], ['PEX-B tubing, blue (cold)', '3/4', 10], ['PEX copper crimp rings, 25 pk', '3/4', 1]]
    },
    'Reverse Osmosis System Install': {
      tasks: [['Mount RO unit and tank under sink', 'm', 0.75], ['Tap cold supply and drain saddle', 'm', 0.5], ['Drill sink or counter, mount faucet', 'm', 0.5], ['Flush system, check for leaks', 'e', 0.5]],
      mats: [['Under-sink RO system', '', 1], ['Dual-outlet angle stop (1/2 x 3/8 x 3/8)', '', 1]]
    },
    /* Appliances */
    'Dishwasher Hookup': {
      tasks: [['Run supply from dual stop', 'e', 0.5], ['Connect drain to disposal or tailpiece', 'e', 0.5], ['Level and secure, run a test cycle', 'e', 0.5]],
      mats: [['Dishwasher connector with elbow', '60 in', 1], ['Dual-outlet angle stop (1/2 x 3/8 x 3/8)', '', 1], ['Dishwasher branch tailpiece', '1-1/2', 1]]
    },
    'Ice Maker Line Install': {
      tasks: [['Find supply, install outlet box or stop', 'm', 0.75], ['Run line to fridge', 'e', 0.5], ['Connect, flush and check for leaks', 'e', 0.25]],
      mats: [['Ice maker outlet box', '', 1], ['Ice maker line (1/4 comp)', '10 ft', 1]]
    },
    'Washing Machine Box Install': {
      tasks: [['Open wall, cut in outlet box', 'm', 1], ['Connect hot and cold, tie in drain', 'm', 1.5], ['Test, new hoses, patch-ready opening', 'e', 0.5]],
      mats: [['Washing machine outlet box with valves', '', 1], ['Washing machine hoses, pair', '5 ft', 1], ['PEX-B tubing, red (hot)', '1/2', 10], ['PEX-B tubing, blue (cold)', '1/2', 10], ['PEX copper crimp rings, 25 pk', '1/2', 1]]
    },
    /* General */
    'Service Call and Diagnosis': {
      tasks: [['Trip, inspect and diagnose the problem', 'e', 1], ['Review findings and price with customer', 'e', 0.25]],
      mats: []
    },
    /* Maintenance plan visit. Keep this one last: new services are added at the end so the ones before keep their ids. */
    'Plumbing Maintenance Visit': {
      tasks: [['Check water pressure and the main shutoff', 'e', 0.25], ['Flush the water heater, test the relief valve', 'm', 0.5], ['Check every toilet for leaks and running', 'e', 0.25], ['Check faucets, stops and supply lines under every sink', 'e', 0.25], ['Check drains, hose bibs and the meter for hidden leaks', 'e', 0.25], ['Go over what was found with the customer', 'e', 0.25]],
      mats: []
    }
  },
};
