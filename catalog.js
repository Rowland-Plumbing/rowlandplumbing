/* Rowland Plumbing materials price book.
   CATALOG = [ [key, category, [ [type, [ "Name|unit|size=price,size=price", ... ]], ... ]], ... ]
   Use "=price" when an item has one size. Prices are rough retail estimates in USD, for quoting only. */
const CATALOG=[
["pipe","Pipe & tubing",[
 ["PEX-A (expansion, F1960)",["PEX-A tubing, red (hot)|ft|1/2=0.62,3/4=1.05,1=1.78","PEX-A tubing, blue (cold)|ft|1/2=0.62,3/4=1.05,1=1.78","PEX-A tubing, white|ft|1/2=0.58,3/4=0.98,1=1.70","PEX-A coil, 100 ft|coil|1/2=59,3/4=99,1=169"]],
 ["PEX-B (crimp / cinch, F1807)",["PEX-B tubing, red (hot)|ft|1/2=0.42,3/4=0.78,1=1.32","PEX-B tubing, blue (cold)|ft|1/2=0.42,3/4=0.78,1=1.32","PEX-B tubing, white|ft|1/2=0.40,3/4=0.74,1=1.28","PEX-B stick, 10 ft|stick|1/2=5.20,3/4=8.90,1=14.50","PEX-B coil, 100 ft|coil|1/2=39,3/4=72,1=126"]],
 ["Copper",["Type M copper pipe, 10 ft|stick|1/2=24,3/4=39,1=62","Type L copper pipe, 10 ft|stick|1/2=32,3/4=54,1=88,1-1/4=118","Type K copper pipe, 20 ft|stick|3/4=125,1=190","Soft copper coil, Type L, 20 ft|coil|3/8=38,1/2=52,3/4=95","Soft copper coil, Type L, 60 ft|coil|1/2=148,3/4=265"]],
 ["CPVC (CTS)",["CPVC pipe, 10 ft|stick|1/2=7.50,3/4=12.50,1=19"]],
 ["PVC pressure",["PVC Sch 40 pressure pipe, 10 ft|stick|1/2=4.80,3/4=6.20,1=8.50,1-1/4=11,1-1/2=13,2=17","PVC Sch 80 pipe, 10 ft|stick|1/2=12,3/4=15,1=22"]],
 ["PVC & ABS drain (DWV)",["PVC Sch 40 DWV foam core, 10 ft|stick|1-1/2=14,2=18,3=32,4=42","PVC Sch 40 DWV solid, 10 ft|stick|1-1/2=16,2=21,3=39,4=52","ABS DWV pipe, 10 ft|stick|1-1/2=16,2=21,3=38,4=52","PVC SDR 35 sewer pipe, 10 ft|stick|4=34,6=78"]],
 ["Cast iron",["No-hub cast iron pipe, 10 ft|stick|2=78,3=105,4=135"]],
 ["Steel & gas",["Black iron pipe, 10 ft|stick|1/2=24,3/4=31,1=44,1-1/4=58","Galvanized steel pipe, 10 ft|stick|1/2=28,3/4=36,1=52","CSST gas tubing|ft|3/8=3.10,1/2=3.90,3/4=5.60,1=7.80"]],
 ["Water service",["Poly (PE) water service pipe, 100 ft|coil|3/4=68,1=95,1-1/4=142","Copper water service, Type K soft, 60 ft|coil|3/4=310,1=455"]]
]],
["fittings","Fittings",[
 ["Copper sweat",["Copper 90° elbow|ea|1/2=1.60,3/4=3.40,1=8.90","Copper 45° elbow|ea|1/2=1.90,3/4=3.80,1=9.50","Copper street 90°|ea|1/2=2.10,3/4=4.20,1=10.50","Copper tee|ea|1/2=2.40,3/4=6.10,1=14","Copper reducing tee|ea|3/4x3/4x1/2=6.50,1x3/4x3/4=14,1x1x3/4=15","Copper coupling (with stop)|ea|1/2=0.95,3/4=2.10,1=4.80","Copper slip (repair) coupling|ea|1/2=1.80,3/4=3.20,1=6.90","Copper reducing coupling|ea|3/4x1/2=3.60,1x3/4=7.80","Copper cap|ea|1/2=1.20,3/4=2.40,1=4.90","Copper male adapter (MPT)|ea|1/2=3.40,3/4=5.80,1=11","Copper female adapter (FPT)|ea|1/2=3.90,3/4=6.40,1=12","Copper union|ea|1/2=12,3/4=18,1=29","Copper drop-ear elbow (1/2 FPT)|ea|1/2=6.90","Copper stub-out elbow|ea|1/2x3/8=5.80"]],
 ["Copper press (ProPress type)",["Press 90° elbow|ea|1/2=5.90,3/4=8.40,1=14.50","Press 45° elbow|ea|1/2=6.40,3/4=9.20,1=16","Press tee|ea|1/2=8.90,3/4=13.50,1=24","Press coupling (with stop)|ea|1/2=4.20,3/4=5.90,1=9.80","Press slip coupling (no stop)|ea|1/2=5.40,3/4=7.20","Press reducing coupling|ea|3/4x1/2=7.90,1x3/4=13","Press male adapter (MPT)|ea|1/2=7.90,3/4=10.50,1=17","Press female adapter (FPT)|ea|1/2=8.90,3/4=12.50,1=19","Press cap|ea|1/2=4.90,3/4=6.90,1=11","Press union|ea|1/2=24,3/4=33","Press ball valve|ea|1/2=29,3/4=39,1=62"]],
 ["PEX crimp / cinch (brass)",["PEX crimp 90° elbow|ea|1/2=1.40,3/4=2.60,1=5.90","PEX crimp tee|ea|1/2=1.90,3/4=3.50,1=7.80","PEX crimp reducing tee|ea|3/4x1/2x1/2=3.80,3/4x3/4x1/2=3.90,1x3/4x3/4=8.40","PEX crimp coupling|ea|1/2=1.10,3/4=1.90,1=4.20","PEX crimp reducing coupling|ea|3/4x1/2=2.40,1x3/4=4.60","PEX crimp male adapter (MPT)|ea|1/2=2.60,3/4=4.10,1=8.20","PEX crimp female adapter (FPT)|ea|1/2=3.20,3/4=4.90,1=9.40","PEX crimp sweat adapter|ea|1/2=2.20,3/4=3.80","PEX crimp drop-ear elbow|ea|1/2=6.20","PEX crimp plug|ea|1/2=1.20,3/4=1.90","PEX copper crimp rings, 25 pk|box|1/2=8.90,3/4=11.50,1=16","PEX stainless cinch clamps, 25 pk|box|1/2=10.50,3/4=13.50,1=18","PEX copper stub-out, 6 in|ea|1/2=5.40"]],
 ["PEX-A expansion",["PEX-A expansion 90° elbow|ea|1/2=2.90,3/4=4.90,1=9.80","PEX-A expansion tee|ea|1/2=3.80,3/4=6.40,1=12.50","PEX-A expansion coupling|ea|1/2=2.10,3/4=3.40,1=6.80","PEX-A expansion male adapter|ea|1/2=4.20,3/4=6.30,1=11.80","PEX-A expansion female adapter|ea|1/2=5.10,3/4=7.40","PEX-A expansion sweat adapter|ea|1/2=3.60,3/4=5.80","PEX-A expansion plug|ea|1/2=1.90,3/4=2.80","PEX-A expansion rings, 25 pk|box|1/2=9.80,3/4=15.50,1=24","PEX-A reinforcing rings, 10 pk|box|1/2=7.90,3/4=11.20"]],
 ["Push-to-connect",["Push-fit coupling|ea|1/2=8.90,3/4=13.50,1=22","Push-fit 90° elbow|ea|1/2=10.20,3/4=15.80,1=26","Push-fit tee|ea|1/2=13.50,3/4=20,1=34","Push-fit slip repair coupling|ea|1/2=17,3/4=26","Push-fit end stop (cap)|ea|1/2=7.40,3/4=10.90","Push-fit x MPT connector|ea|1/2=9.40,3/4=13.80","Push-fit x FPT connector|ea|1/2=9.90,3/4=14.20","Push-fit demount clip|ea|1/2=1.50,3/4=1.70"]],
 ["PVC & ABS drain (DWV)",["DWV 1/4 bend (90°)|ea|1-1/2=2.10,2=3.20,3=7.80,4=13","DWV long sweep 1/4 bend|ea|1-1/2=3.40,2=5.20,3=11.50,4=19","DWV 1/8 bend (45°)|ea|1-1/2=1.80,2=2.70,3=6.20,4=10.50","DWV 1/16 bend (22.5°)|ea|2=3.80,3=7.60,4=12.80","DWV street 1/4 bend|ea|1-1/2=2.40,2=3.60,3=8.90","DWV sanitary tee|ea|1-1/2=2.70,2=4.10,3=9.80,4=17","DWV reducing sanitary tee|ea|2x2x1-1/2=4.90,3x3x2=11.20,4x4x2=18","DWV wye|ea|1-1/2=3.90,2=5.40,3=12,4=19","DWV reducing wye|ea|3x3x2=11.50,4x4x2=17,4x4x3=21","DWV combo wye & 1/8 bend|ea|2=7.20,3=14.50,4=24","DWV double sanitary tee (cross)|ea|1-1/2=6.80,2=9.20,3=21","DWV coupling|ea|1-1/2=0.95,2=1.40,3=3.40,4=5.90","DWV flush reducer bushing|ea|2x1-1/2=2.10,3x2=4.80,4x3=8.90","DWV cleanout adapter with plug|ea|1-1/2=5.40,2=6.80,3=10.50,4=14","DWV test tee with plug|ea|2=9.20,3=14,4=21","DWV trap adapter (slip joint)|ea|1-1/2=3.10,1-1/2x1-1/4=3.30","DWV P-trap (solvent weld)|ea|1-1/2=5.20,2=7.80","DWV cap|ea|1-1/2=1.60,2=2.20,3=4.90,4=7.80","Closet flange, PVC with steel ring|ea|4x3=12.50,3=9.90","Closet flange, offset|ea|4x3=17","Closet flange repair ring|ea|=9.80","DWV closet bend (4x3)|ea|=11.50","DWV vent 90° (short turn)|ea|1-1/2=1.90,2=2.90","DWV double wye|ea|2=9.80,3=22","DWV two-way cleanout tee|ea|3=19,4=27","DWV male adapter (MPT)|ea|1-1/2=1.80,2=2.40","DWV female adapter (FPT)|ea|1-1/2=1.90,2=2.60"]],
 ["PVC pressure (Sch 40)",["PVC 90° elbow|ea|1/2=0.55,3/4=0.75,1=1.40,1-1/2=2.80,2=3.90","PVC 45° elbow|ea|1/2=0.90,3/4=1.10,1=1.80,2=4.40","PVC tee|ea|1/2=0.70,3/4=0.95,1=1.90,2=5.10","PVC coupling|ea|1/2=0.45,3/4=0.60,1=1.10,2=2.60","PVC male adapter|ea|1/2=0.70,3/4=0.95,1=1.60,2=3.90","PVC female adapter|ea|1/2=0.85,3/4=1.10,1=1.80,2=4.40","PVC cap|ea|1/2=0.60,3/4=0.80,1=1.30","PVC union|ea|1/2=6.20,3/4=7.40,1=9.90","PVC reducer bushing|ea|3/4x1/2=0.90,1x3/4=1.40,2x1-1/2=3.20"]],
 ["CPVC",["CPVC 90° elbow|ea|1/2=0.55,3/4=1.10","CPVC tee|ea|1/2=0.75,3/4=1.60","CPVC coupling|ea|1/2=0.45,3/4=0.90","CPVC male adapter (brass insert)|ea|1/2=4.20,3/4=6.40","CPVC female adapter (brass insert)|ea|1/2=4.60,3/4=6.90","CPVC cap|ea|1/2=0.60,3/4=1","CPVC 45° elbow|ea|1/2=0.75,3/4=1.30","CPVC union|ea|1/2=6.40,3/4=8.20","CPVC drop-ear elbow (brass thread)|ea|1/2=5.90","CPVC stub-out elbow (copper)|ea|1/2=6.80","CPVC ball valve|ea|1/2=6.90,3/4=9.40"]],
 ["Threaded (black, galvanized, brass)",["Black iron 90° elbow|ea|1/2=2.90,3/4=3.80,1=6.20","Black iron tee|ea|1/2=3.60,3/4=4.80,1=7.90","Black iron coupling|ea|1/2=2.40,3/4=3.10,1=4.90","Black iron union|ea|1/2=9.80,3/4=12.50,1=17","Black iron cap|ea|1/2=2.10,3/4=2.80","Black iron plug|ea|1/2=1.90,3/4=2.40","Black iron nipple|ea|1/2 x close=1.90,1/2 x 3 in=2.90,1/2 x 6 in=4.60,3/4 x close=2.60,3/4 x 3 in=3.60,3/4 x 6 in=5.40","Galvanized 90° elbow|ea|1/2=3.40,3/4=4.40,1=7.10","Galvanized tee|ea|1/2=4.20,3/4=5.60","Galvanized nipple|ea|1/2 x close=2.30,1/2 x 4 in=3.90,3/4 x close=3.10,3/4 x 4 in=4.80","Brass nipple|ea|1/2 x close=4.90,1/2 x 3 in=6.80,3/4 x close=6.90,3/4 x 3 in=8.90","Brass 90° elbow (FPT)|ea|1/2=6.90,3/4=10.50","Brass tee (FPT)|ea|1/2=8.90,3/4=13.50","Brass hex bushing|ea|3/4x1/2=4.80,1x3/4=7.20","Brass street elbow|ea|1/2=6.40,3/4=9.80"]],
 ["Cast iron no-hub",["No-hub 1/4 bend|ea|2=14,3=19,4=27","No-hub 1/8 bend|ea|2=12,3=16,4=22","No-hub sanitary tee|ea|2=19,3=26,4=38","No-hub wye|ea|2=21,3=29,4=42","No-hub combo wye & 1/8 bend|ea|3=44,4=62","No-hub closet bend (4x3)|ea|=39","No-hub cleanout tee with plug|ea|3=42,4=56"]],
 ["Poly insert (barbed)",["Insert coupling|ea|3/4=1.40,1=1.90","Insert 90° elbow|ea|3/4=1.90,1=2.60","Insert tee|ea|3/4=2.60,1=3.40","Insert male adapter (MPT)|ea|3/4=1.60,1=2.10","Stainless hose clamps, 10 pk|box|3/4 to 1=9.90"]],
 ["Transition & repair",["Dielectric union (sweat x FPT)|ea|1/2=12.50,3/4=15.80","Dielectric nipple, lined|ea|3/4 x 4 in=11,3/4 x 6 in=13","No-hub shielded coupling|ea|1-1/2=9.80,2=11.50,3=14,4=17","Flexible rubber coupling (Fernco type)|ea|1-1/2=7.90,2=8.90,3=11,4=13","Cast iron to PVC transition coupling|ea|2=12,3=15,4=18","Galvanized to PEX transition|ea|1/2=9.90,3/4=12.50","CPVC to copper transition|ea|1/2=6.80,3/4=8.90","Pipe repair clamp (full circle)|ea|1/2=14,3/4=16,1=19","Compression repair coupling|ea|1/2=6.90,3/4=9.40"]],
 ["Compression & flare",["Compression coupling|ea|3/8=3.90,1/2=5.40","Compression 90° elbow|ea|3/8=4.40,1/2=6.20","Compression nut & ferrule set, 2 pk|pk|1/4=2.20,3/8=2.60,1/2=3.10","Compression to MPT adapter|ea|3/8 x 1/2=4.80,1/2 x 1/2=5.60","Flare union|ea|3/8=6.40,1/2=8.20"]]
]],
["valves","Valves & controls",[
 ["Shutoff valves",["Ball valve, full port, sweat|ea|1/2=14,3/4=19,1=32","Ball valve, full port, threaded FPT|ea|1/2=13,3/4=18,1=29","Ball valve, PEX crimp|ea|1/2=14.50,3/4=19.50,1=33","Ball valve, PEX-A expansion|ea|1/2=17,3/4=23","Ball valve, push-fit|ea|1/2=24,3/4=33","Gate valve, threaded|ea|1/2=14,3/4=19","Angle stop, 1/4-turn (1/2 sweat x 3/8 comp)|ea|=9.80","Angle stop, 1/4-turn (1/2 PEX x 3/8 comp)|ea|=10.50","Angle stop, 1/4-turn (1/2 push x 3/8 comp)|ea|=14.90","Angle stop, 1/4-turn (1/2 FIP x 3/8 comp)|ea|=9.40","Straight stop, 1/4-turn (1/2 x 3/8 comp)|ea|=9.90","Dual-outlet angle stop (1/2 x 3/8 x 3/8)|ea|=19.80","Main shutoff ball valve with drain|ea|3/4=34,1=48"]],
 ["Pressure & safety",["Pressure reducing valve (PRV)|ea|3/4=89,1=124","T&P relief valve, 150 psi|ea|3/4=19.50","Thermal expansion tank|ea|2 gal=52,4.5 gal=74","Water hammer arrestor|ea|1/2 MPT=19,1/2 sweat=18","Washer hammer arrestors, pair|pk|=29","Water pressure test gauge (hose thread)|ea|=12.50","Thermostatic mixing valve|ea|1/2=89,3/4=105"]],
 ["Backflow & check",["Spring check valve|ea|1/2=14,3/4=19,1=31","Swing check valve|ea|3/4=22,1=33","Sump pump check valve|ea|1-1/2=19,2=24","Hose bib vacuum breaker|ea|=6.40","Dual check backflow preventer|ea|3/4=64","Pressure vacuum breaker (PVB)|ea|3/4=165,1=215"]],
 ["Outdoor water",["Hose bib, standard|ea|1/2=12.50,3/4=14","Frost-free sillcock with vacuum breaker|ea|8 in=34,10 in=36,12 in=39","Yard hydrant|ea|3 ft=98,4 ft=112"]],
 ["Gas valves",["Gas ball valve, threaded|ea|1/2=14,3/4=19,1=27","Gas appliance shutoff (flare x FIP)|ea|1/2=16"]],
 ["Utility boxes",["Washing machine outlet box with valves|ea|=39","Ice maker outlet box|ea|=26","Dryer vent box|ea|=18"]]
]],
["glues","Glues, sealants & solder",[
 ["Solvent cement & primer",["PVC primer, purple|can|8 oz=7.90,16 oz=11.90,32 oz=19","PVC primer, clear|can|8 oz=7.90,16 oz=11.90","PVC cement, medium-body clear|can|8 oz=8.90,16 oz=13.50,32 oz=22","PVC cement, heavy-body gray (large diameter)|can|16 oz=17,32 oz=27","PVC cement, wet-conditions blue|can|8 oz=11.50,16 oz=17","CPVC cement, one-step orange|can|8 oz=10.50,16 oz=15.90","ABS cement, black|can|8 oz=8.20,16 oz=12.50","ABS to PVC transition cement, green|can|8 oz=10.90"]],
 ["Thread sealants",["PTFE tape, white (water)|roll|1/2 in x 520 in=1.40","PTFE tape, yellow (gas)|roll|1/2 in x 260 in=3.40","PTFE tape, pink (high density)|roll|1/2 in x 520 in=3.90","Pipe joint compound (dope)|can|4 oz=6.90,8 oz=9.90","Gas-rated thread sealant|can|4 oz=9.40"]],
 ["Soldering",["Lead-free solder, 1 lb|roll|=34","Water-soluble flux paste|jar|2 oz=7.90,4 oz=11.50","Tinning flux|jar|4 oz=12.90","Flux brushes, 12 pk|pk|=4.90","Emery cloth roll, 1-1/2 in x 5 yd|roll|=8.90","Fitting brush|ea|1/2=4.20,3/4=4.90","Propane cylinder, 14 oz|cyl|=6.90","MAP-Pro cylinder, 14 oz|cyl|=12.90","Heat shield pad|ea|=19"]],
 ["Sealants & putty",["Plumber's putty|tub|14 oz=6.20","100% silicone sealant, clear|tube|=8.90","Kitchen & bath silicone, white|tube|=9.40","Toilet wax ring|ea|standard=3.90,with horn=4.90,extra thick=6.40","Wax-free toilet seal|ea|=12.90","Epoxy putty stick (wet-surface)|ea|=7.90","Leak detection solution (gas)|btl|8 oz=6.90"]]
]],
["heaters","Water heaters & parts",[
 ["Tank water heaters",["Gas water heater, atmospheric vent|ea|40 gal=869,50 gal=979","Gas water heater, power vent|ea|50 gal=1689","Electric water heater|ea|40 gal=649,50 gal=729,80 gal=1149","Hybrid heat pump water heater|ea|50 gal=1699,65 gal=1999"]],
 ["Tankless",["Gas tankless, indoor condensing 199k BTU|ea|=1599","Gas tankless, outdoor 199k BTU|ea|=1449","Electric tankless|ea|18 kW=549,27 kW=699","Tankless isolation valve kit|kit|3/4=89","Tankless descaling kit|kit|=99"]],
 ["Install parts",["Water heater flex connector, corrugated|ea|3/4 x 18 in=12.50,3/4 x 24 in=14.90","Water heater drain pan|ea|22 in=19,24 in=24,26 in=29","Gas appliance flex connector|ea|1/2 x 24 in=19,1/2 x 36 in=22,1/2 x 48 in=26","Sediment trap (drip leg) kit|kit|1/2=14,3/4=18","B-vent pipe, 3 ft|ea|3 in=24,4 in=29","B-vent 90° adjustable elbow|ea|3 in=19,4 in=23","Seismic strap kit|kit|=29","Condensate neutralizer kit|kit|=59"]],
 ["Service parts",["Anode rod, magnesium|ea|44 in=34","Anode rod, aluminum-zinc (odor)|ea|44 in=36","Powered anode rod|ea|=219","Heating element, screw-in|ea|3500 W=17,4500 W=19,5500 W=22","Upper thermostat with ECO|ea|=29","Lower thermostat|ea|=24","Thermocouple|ea|24 in=12.50,36 in=13.90","Gas control valve (thermostat)|ea|=219","Dip tube|ea|=16","Brass full-port drain valve|ea|3/4=19"]]
]],
["fixtures","Fixtures",[
 ["Toilets",["Two-piece toilet, elongated, 1.28 gpf|ea|=219","Two-piece toilet, round, 1.28 gpf|ea|=179","Comfort-height ADA toilet, elongated|ea|=259","One-piece toilet, elongated|ea|=399","Toilet seat, soft close|ea|elongated=39,round=34","Fill valve (universal)|ea|=11.90","Toilet flapper|ea|2 in=6.90,3 in=9.90","Flush valve kit|kit|2 in=24,3 in=29","Tank-to-bowl gasket & bolt kit|kit|=12.90","Closet bolts with caps|set|=4.90","Toilet tank lever|ea|=8.90"]],
 ["Faucets",["Kitchen faucet, pull-down|ea|=189","Kitchen faucet, two-handle with sprayer|ea|=99","Bar / prep faucet|ea|=129","Lavatory faucet, 4 in centerset|ea|=79","Lavatory faucet, 8 in widespread|ea|=149","Laundry / utility faucet|ea|=59","Single-handle cartridge (Moen 1225 type)|ea|=34","Ceramic disc cartridge, 2-handle|ea|=19","Faucet aerator|ea|=5.90","Faucet stem & seat repair kit|kit|=14"]],
 ["Sinks",["Stainless kitchen sink, double bowl 33x22|ea|=219","Stainless undermount, single bowl|ea|=289","Vanity sink, drop-in oval|ea|=59","Pedestal sink|ea|=159","Laundry tub with legs|ea|=119"]],
 ["Disposals & appliances",["Garbage disposal|ea|1/3 hp=109,1/2 hp=149,3/4 hp=239","Disposal power cord kit|kit|=17","Disposal mounting gasket & flange|kit|=19","Dishwasher install kit (3/8 x 3/4 GHT elbow)|kit|=12","Dishwasher air gap|ea|=19","Instant hot water dispenser|ea|=229"]],
 ["Water treatment",["Water softener, 48,000 grain|ea|=699","Whole-house filter housing|ea|1 in=89","Whole-house sediment cartridge, 2 pk|pk|=29","Under-sink RO system|ea|=219","Softener bypass valve|ea|=34"]],
 ["Pumps",["Sump pump, submersible|ea|1/3 hp=149,1/2 hp=199","Sewage ejector pump|ea|1/2 hp=329","Utility pump|ea|1/4 hp=99","Recirculation pump with timer|ea|=239"]]
]],
["showers","Tubs & showers",[
 ["Tubs",["Alcove tub, acrylic 60x30|ea|left drain=399,right drain=399","Alcove tub, enameled steel 60x30|ea|left drain=329,right drain=329","Drop-in soaking tub, 60x32|ea|=699","Tub waste & overflow kit|kit|PVC=29,ABS=29,brass=89","Tub spout|ea|slip-on=29,threaded 1/2 IPS=24,diverter=36"]],
 ["Shower bases & drains",["Shower base, center drain|ea|32x32=229,36x36=269,48x36=339,60x32=389","Shower pan liner (PVC), 5 ft wide|ft|=6.90","Shower drain, PVC|ea|2=24","Shower drain, ABS|ea|2=24","Linear shower drain|ea|36 in=219,48 in=259"]],
 ["Valves & trim",["Shower valve rough-in, pressure balance|ea|=89","Thermostatic shower valve rough-in|ea|=219","Tub & shower trim kit|kit|=129","Shower-only trim kit|kit|=99","Pressure-balance cartridge (Moen 1222 type)|ea|=39","Shower arm & flange|ea|6 in=12.90,10 in=19","Showerhead, 1.8 gpm|ea|=39","Handheld shower with hose|ea|=69","Tub & shower surround, 3-piece|kit|=329"]]
]],
["drains","Drains, traps & vents",[
 ["Traps & tailpieces",["P-trap kit, PVC|kit|1-1/4=6.90,1-1/2=7.40","P-trap kit, ABS|kit|1-1/2=7.40","P-trap, chrome brass|ea|1-1/4=24,1-1/2=27","Tailpiece, slip joint|ea|1-1/2 x 6 in=4.20,1-1/2 x 12 in=5.40","Dishwasher branch tailpiece|ea|1-1/2=6.90","Continuous waste, end outlet|kit|1-1/2=14","Continuous waste, center outlet|kit|1-1/2=13","Slip joint washer & nut pack|pk|1-1/4=3.90,1-1/2=4.20","Extension tube, slip joint|ea|1-1/4 x 12 in=4.90,1-1/2 x 12 in=5.40"]],
 ["Sink & lav drains",["Basket strainer|ea|=14","Pop-up drain with overflow|ea|=24","Push-button (click) drain|ea|with overflow=29,no overflow=29","Grid drain, vessel sink|ea|=24"]],
 ["Floor drains & cleanouts",["Floor drain, PVC with strainer|ea|2=19,3=29","Cleanout plug, threaded|ea|2=3.20,3=5.40,4=6.90","Mechanical test plug|ea|2=6.90,3=8.90,4=11.50","Inflatable test ball|ea|3-4=39"]],
 ["Venting",["Air admittance valve (AAV)|ea|1-1/2 to 2=24,3 to 4=49","Roof vent flashing boot|ea|1-1/2 to 3=14,3 to 4=17","Vent pipe cap / rain cap|ea|3=12"]]
]],
["supply","Supply lines & connectors",[
 ["Braided stainless supplies",["Faucet supply line (3/8 comp x 1/2 FIP)|ea|12 in=7.90,16 in=8.90,20 in=9.90,30 in=11.90","Toilet supply line (3/8 comp x 7/8 BC)|ea|9 in=7.40,12 in=7.90,16 in=8.90,20 in=9.90","Dishwasher connector with elbow|ea|48 in=17,60 in=19","Ice maker line (1/4 comp)|ea|5 ft=13,10 ft=16,25 ft=24","Washing machine hoses, pair|pk|4 ft=24,5 ft=26,6 ft=29"]],
 ["Risers & stub-outs",["Chrome flex riser, 3/8 OD|ea|12 in=5.90,20 in=7.40","Copper stub-out, 1/2 PEX x 1/2 OD|ea|6 in=5.40,8 in=6.20","Escutcheon, split flange chrome|ea|1/2 IPS=2.40,1/2 CTS=2.20"]],
 ["Gas connectors",["Gas range connector, 1/2 ID|ea|48 in=36,60 in=42","Gas dryer connector, 3/8 ID|ea|48 in=29","CSST straight fitting|ea|3/8=14,1/2=16,3/4=22","CSST termination fitting (flange)|ea|1/2=24","CSST bonding clamp|ea|=12"]]
]],
["supports","Hangers, supports & insulation",[
 ["Hangers & straps",["Copper tube strap|ea|1/2=0.45,3/4=0.55","Two-hole PVC strap|ea|1/2=0.35,3/4=0.40,2=0.90","Plumber's tape (galvanized), 10 ft|roll|=6.90","J-hook hanger|ea|1/2=0.90,3/4=1.10,2=1.90,3=2.40","Clevis hanger|ea|1/2=3.40,3/4=3.60,2=4.40,3=5.20,4=5.90","Split ring hanger|ea|1/2=2.90,3/4=3.20","Riser clamp|ea|2=8.90,3=10.50,4=12.50","PEX tubing clip, 25 pk|bag|1/2=4.90,3/4=6.20","PEX bend support|ea|1/2=1.90,3/4=2.60","Suspension clamp (pipe isolator)|ea|1/2=0.90,3/4=1.10","Threaded rod, 3/8 x 6 ft|ea|=6.90"]],
 ["Protection",["Nail protector plate|ea|1-1/2 x 3 in=0.70,1-1/2 x 5 in=1,stack plate=2.40","Plastic pipe grommet / isolator|ea|1/2=0.60,3/4=0.70","Foam pipe insulation, 6 ft|ea|1/2=2.90,3/4=3.40,1=4.20","Pipe insulation tape|roll|=7.90","Heat tape with thermostat|ea|6 ft=39,12 ft=49"]]
]],
["supplies","Tools & shop supplies",[
 ["Cutting & prep",["Tubing cutter replacement wheel|ea|=7.90","PVC ratchet cutter blade|ea|=12.90","Hacksaw blades, 2 pk|pk|=6.90","Reciprocating saw blades, 5 pk|pk|=14","Deburring / reaming tool|ea|=12.90","Utility knife blades, 10 pk|pk|=6.90"]],
 ["Fasteners & anchors",["Wood screws, #8 x 1-1/4, box|box|=8.90","Concrete anchors, 1/4 in, 25 pk|pk|=12.90","Zip ties, 100 pk|pk|=6.90","Wood shims, bundle|bundle|=4.90"]],
 ["Consumables",["Shop rags, 50 ct|box|=14","Nitrile gloves, 100 ct|box|=16","Drop cloth, canvas|ea|=19","Drain cleaning cable|ea|25 ft=49","Enzyme drain maintenance|btl|32 oz=19","Batteries, AA 8 pk|pk|=9.90"]]
]]
];
/* Tools, equipment and safety gear. Same shape as the materials above, with a fourth field for the kind. */
CATALOG.push(
["tool-power","Power tools",[
 ["Drills & drivers",["Cordless drill/driver, 18V|ea|=149","Cordless impact driver, 18V|ea|=159","Cordless hammer drill, 18V|ea|=199","Right-angle drill|ea|=279","Rotary hammer, SDS|ea|=249","Hole saw kit, plumber's|kit|=89"]],
 ["Saws & cutters",["Reciprocating saw, cordless|ea|=179","Oscillating multi-tool|ea|=129","Portable band saw|ea|=329","Circular saw, cordless|ea|=169","Cordless pipe cutter|ea|=249"]],
 ["Press, crimp & expansion",["Press tool, copper and PEX|ea|=2899","Press jaw set, copper|set|1/2 to 1 in=899","PEX expansion tool, cordless|ea|=449","PEX crimp tool, cordless|ea|=499"]],
 ["Batteries & chargers",["Battery, 18V 5.0 Ah|ea|=129","Battery, 18V 2.0 Ah|ea|=69","Rapid charger, 18V|ea|=79"]]
],"tool"],
["tool-hand","Hand tools",[
 ["Wrenches",["Pipe wrench, aluminum|ea|14 in=49,18 in=69,24 in=99","Basin wrench|ea|=29","Adjustable wrench|ea|8 in=19,10 in=24,12 in=29","Faucet and sillcock key|ea|=12","Strap wrench|ea|=24","Internal pipe wrench|ea|=29"]],
 ["Cutters & deburring",["Tubing cutter|ea|mini=14,standard=24","PVC ratchet cutter|ea|=29","PEX cutter|ea|=19","Hacksaw|ea|=19","Deburring tool|ea|=12","Cable cutter|ea|=29"]],
 ["PEX & crimp, manual",["PEX crimp tool, manual|ea|1/2 to 1 in=89","Cinch clamp tool|ea|=69","Crimp ring removal tool|ea|=39","Go/no-go gauge|ea|=9"]],
 ["Pliers & general",["Tongue-and-groove pliers|ea|10 in=29,12 in=34","Screwdriver set|set|=29","Utility knife|ea|=12","Hammer, 16 oz|ea|=24","Pry bar|ea|=19","Flashlight, LED|ea|=29","Headlamp|ea|=24"]],
 ["Measuring & layout",["Tape measure|ea|25 ft=19","Torpedo level|ea|=15","Level, 24 in|ea|=29","Pipe marker|pk|=8","Stud finder|ea|=29"]],
 ["Soldering & brazing",["Torch kit, MAP-Pro|kit|=79","Self-igniting torch head|ea|=59","Flame protector cloth|ea|=19","Fitting brush|ea|1/2=6,3/4=7","Solder sweat tool|ea|=12"]]
],"tool"],
["tool-drain","Drain & sewer tools",[
 ["Augers & snakes",["Closet auger|ea|3 ft=49,6 ft=69","Drum auger, hand|ea|25 ft=59","Drum machine, cordless|ea|=599","Drum machine, 75 ft|ea|=1499","Sectional drain machine|ea|=3299"]],
 ["Cameras & locating",["Sewer inspection camera|ea|=3999","Pipe locator|ea|=1499","Handheld inspection scope|ea|=129"]],
 ["Plungers & jetting",["Flange plunger|ea|=19","Cup plunger|ea|=14","Water jetter|ea|=3999","Drain bladder|ea|1-1/2 to 3 in=39,3 to 6 in=69"]]
],"tool"],
["tool-test","Testing & diagnostic",[
 ["Pressure & leaks",["Hydrostatic test pump|ea|=299","Water pressure gauge|ea|=19","Test gauge, 0 to 15 psi|ea|=39","Combustible gas leak detector|ea|=199","Digital manometer|ea|=149","Test plug|ea|2 in=19,3 in=24,4 in=29"]],
 ["Electrical & temperature",["Multimeter|ea|=79","Non-contact voltage tester|ea|=24","Infrared thermometer|ea|=39","Thermal camera|ea|=399","Moisture meter|ea|=49"]]
],"tool"],
["equip-access","Ladders & moving",[
 ["Ladders",["Step ladder, fiberglass|ea|6 ft=149,8 ft=219","Extension ladder, fiberglass|ea|24 ft=329","Multi-position ladder|ea|=249"]],
 ["Carts & lifts",["Appliance hand truck|ea|=229","Moving dolly|ea|=39","Furniture straps|set|=24","Water heater lift strap|ea|=29"]]
],"equipment"],
["equip-power","Pumps, power & lighting",[
 ["Pumps & vacuums",["Utility pump, 1/4 hp|ea|=169","Submersible sump pump, spare|ea|=199","Wet/dry vac|ea|12 gal=149","Shop vac, cordless|ea|=179"]],
 ["Power & lighting",["Generator, 3500 W|ea|=599","Extension cord, 12 ga|ea|50 ft=59,100 ft=99","Work light, LED|ea|=79","GFCI cord adapter|ea|=39"]]
],"equipment"],
["equip-truck","Truck & job site",[
 ["Storage",["Parts organizer|ea|=29","Tool bag|ea|=59","Rolling tool box|ea|=129","Pipe tube, truck mount|ea|=149"]],
 ["Job site",["Floor protection runner|roll|=39","Wet floor sign|ea|=19","Traffic cone|ea|=14","Tarp, 10 x 12|ea|=24"]]
],"equipment"],
["safety-ppe","Personal protection",[
 ["Eyes, ears & breathing",["Safety glasses|pr|=9","Safety goggles|pr|=14","Ear plugs, 50 pr|box|=19","Ear muffs|pr|=24","N95 respirators, 20 pk|box|=29","Half-face respirator|ea|=39"]],
 ["Hands, knees & feet",["Work gloves|pr|M=15,L=15,XL=15","Cut-resistant gloves|pr|=19","Knee pads|pr|=39","Shoe covers, 100 ct|box|=24","Rubber boots|pr|=49"]],
 ["Visibility & head",["Hard hat|ea|=29","Bump cap|ea|=19","Hi-vis vest|ea|=12"]]
],"safety"],
["safety-site","Job site safety",[
 ["Emergency",["First aid kit|kit|=39","Fire extinguisher, ABC|ea|=59","Eye wash bottle|ea|=12"]],
 ["Hazards",["Confined space gas monitor|ea|=399","Caution tape|roll|=12","Lockout/tagout kit|kit|=79"]]
],"safety"]
);
