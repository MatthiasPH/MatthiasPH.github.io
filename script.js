(() => {
  const menu = document.querySelector('.menu-toggle');
  const mobile = document.getElementById('mobile-menu');
  if (menu && mobile) {
    const close = () => {menu.setAttribute('aria-expanded','false'); mobile.hidden=true;};
    menu.addEventListener('click', () => {
      const on = menu.getAttribute('aria-expanded')==='true';
      menu.setAttribute('aria-expanded',String(!on)); mobile.hidden=on;
    });
    mobile.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    window.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  }
  const shell = document.querySelector('[data-demo-viewer]');
  if (!shell) return;
  const canvas=shell.querySelector('canvas');
  const model=shell.querySelector('model-viewer');
  const ctx=canvas.getContext('2d');
  let w=0,h=0,az=.65,elev=.35,scale=1,drag=false,px=0,py=0;
  const dims=()=>{
    const dpr=Math.min(window.devicePixelRatio||1,2);const rect=canvas.getBoundingClientRect();
    w=rect.width;h=rect.height;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);render();
  };
  const rot=p=>{
    const [x,y,z]=p;
    const X=x*Math.cos(az)-y*Math.sin(az),Y=x*Math.sin(az)+y*Math.cos(az);
    const Z=z*Math.cos(elev)-Y*Math.sin(elev), D=z*Math.sin(elev)+Y*Math.cos(elev);
    const s=Math.min(w*.26,h*.35)*scale;
    return [w*.48+X*s,h*.70-Z*s,D];
  };
  const parts=[];
  const addBox=(name,a,b,thick,fill)=>{
    const va=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
    const L=Math.hypot(...va), u=va.map(x=>x/L),v=[-u[1],u[0],0];
    let vn=Math.hypot(...v);const V=vn>0.02?v.map(x=>x/vn):[0,1,0];
    const W=[u[1]*V[2]-u[2]*V[1],u[2]*V[0]-u[0]*V[2],u[0]*V[1]-u[1]*V[0]];
    const p0=[a[0],a[1],a[2]];
    const vertices=[];
    for(const pt of [a,b])for(const s1 of [-1,1])for(const s2 of [-1,1])vertices.push(pt.map((x,i)=>x+V[i]*thick*s1+W[i]*thick*s2));
    const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
    parts.push({vertices,faces,fill});
  };
  const addCyl=(name,center,r,depth,fill)=>{
    // Cylinders are drawn as simple octagonal disc housings, aligned with Y axis.
    const pts=[];
    for(let side of [-1,1])for(let j=0;j<12;j++){
      const ang=j*Math.PI/6;pts.push([center[0]+r*Math.cos(ang),center[1]+side*depth/2,center[2]+r*Math.sin(ang)]);
    }
    const faces=[];faces.push([...Array(12).keys()]);faces.push([...Array(12).keys()].map(x=>x+12).reverse());
    for(let j=0;j<12;j++)faces.push([j,(j+1)%12,(j+1)%12+12,j+12]);
    parts.push({vertices:pts,faces,fill});
  };
  addCyl('base',[0,0,.10],.34,.18,'#e15e25');
  addBox('pedestal',[0,0,.18],[0,0,.55],.16,'#767676');
  addCyl('shoulder',[.03,0,.64],.17,.30,'#ff742e');
  addBox('upper arm',[.09,0,.65],[.59,0,1.23],.085,'#adadad');
  addCyl('elbow',[.59,0,1.23],.145,.27,'#e15e25');
  addBox('forearm',[.65,0,1.26],[1.10,0,1.43],.095,'#858585');
  addCyl('wrist',[1.10,0,1.43],.117,.18,'#ff742e');
  addBox('gripper body',[1.12,0,1.43],[1.32,0,1.43],.11,'#e15e25');
  addBox('finger one',[1.30,-.15,1.43],[1.56,-.15,1.43],.039,'#d7d7d7');
  addBox('finger two',[1.30,.15,1.43],[1.56,.15,1.43],.039,'#d7d7d7');
  function render(){
    if(!ctx||!w||!h)return;
    ctx.clearRect(0,0,w,h);
    // Ground plane in perspective
    ctx.lineWidth=1;ctx.strokeStyle='#aaaaaa16';
    for(let i=-5;i<=5;i++){
      let a=rot([-2.5,i*.48,0]),b=rot([2.5,i*.48,0]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
      a=rot([i*.48,-2.5,0]);b=rot([i*.48,2.5,0]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }
    const surfaces=[];
    for(const part of parts){
      const p=part.vertices.map(rot);
      for(let j=0;j<part.faces.length;j++){
        const face=part.faces[j],v=face.map(i=>p[i]);
        const depth=v.reduce((s,q)=>s+q[2],0)/v.length;
        surfaces.push({v,depth,fill:part.fill,shade:Math.max(.6,1-j*.017)});
      }
    }
    surfaces.sort((a,b)=>b.depth-a.depth);
    for(const {v,fill,shade} of surfaces){
      ctx.beginPath();ctx.moveTo(v[0][0],v[0][1]);for(let k=1;k<v.length;k++)ctx.lineTo(v[k][0],v[k][1]);ctx.closePath();ctx.fillStyle=fill;ctx.globalAlpha=.92*shade;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#121212bb';ctx.lineWidth=1.25;ctx.stroke();
    }
  }
  canvas.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;az+=(e.clientX-px)*.007;elev=Math.max(-.7,Math.min(1.2,elev+(e.clientY-py)*.004));px=e.clientX;py=e.clientY;render()});
  canvas.addEventListener('pointerup',()=>drag=false);
  canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();scale=Math.max(.55,Math.min(2.3,scale*(1-e.deltaY*.0008)));render();}},{passive:false});
  const reset=shell.querySelector('.reset-viewer');
  reset.addEventListener('click',()=>{az=.65;elev=.35;scale=1;render();if(model&&model.classList.contains('ready')){model.cameraOrbit='30deg 66deg 125%';}});
  window.addEventListener('resize',dims);dims();
  // The offline fallback is always interactive. Replace it when the actual GLB renderer is ready.
  if(model){
    window.customElements.whenDefined('model-viewer').then(()=>{
      model.addEventListener('load',()=>{model.classList.add('ready');canvas.style.display='none';},{once:true});
      model.addEventListener('error',()=>{model.classList.remove('ready');canvas.style.display='block';});
    });
  }
})();

// Keep the case study sequence in sync with the curated project archive.
(() => {
  const sequence = [
    ['level-one-rocket', 'Level 1 Rocket Launch'],
    ['rc-car', 'Custom RC Car'],
    ['gearbox', 'Gearbox Design'],
    ['mirage', 'Mirage Delta Canard'],
    ['warman', 'Warman Design Project'],
    ['quadruped', 'Quadruped Robot — V2'],
    ['injection-moulding', 'Injection Moulding & Polymer Manufacturing'],
    ['robotic-arm', 'Robotic Arm'],
    ['electronics', 'Modular Electronics Control Board'],
    ['pencil-plotter', 'Pencil Plotter']
  ];
  const back = document.querySelector('.case-back > span');
  if (!back) return;
  const slug = location.pathname.split('/').pop().replace(/\.html$/, '');
  const index = sequence.findIndex(([id]) => id === slug);
  if (index < 0) return;
  const number = i => String(i + 1).padStart(2, '0');
  back.textContent = `${number(index)} / ${String(sequence.length).padStart(2, '0')}`;
  // Static previous and next navigation is generated in each case-study page.
  // Leave these links intact so navigation also works without JavaScript.
})();


// Engineering timelines for every case study. Insert before next-project navigation.
(() => {
  const timelines = {
  "level-one-rocket": [
    {
      "title": "Level 1 rocket · design to flight",
      "intro": "The original rocket progressed from simulation to manufacture and a completed launch.",
      "events": [
        [
          "August 2026",
          "Concept and simulation",
          "Developed the initial rocket design in OpenRocket.",
          "complete"
        ],
        [
          "September 2026",
          "Manufacturing",
          "Manufactured the components for the first rocket.",
          "complete"
        ],
        [
          "October 2026",
          "Final fabrication and finishing",
          "Completed the assembly and painted the rocket in preparation for launch.",
          "complete"
        ],
        [
          "1 November 2026",
          "Launch and validation",
          "Launched the Level 1 rocket; the recorded project results were approximately 550 m altitude and Mach 0.4.",
          "complete"
        ]
      ]
    },
    {
      "title": "V2 development timeline",
      "intro": "Personal rocket development following the Level 1 launch · December 2026. V2 has not yet flown.",
      "events": [
        [
          "14 December 2026",
          "Onboard electronics acquired",
          "Received the ESP32-CAM and other electronics components for the second build. Early structural prototyping also began.",
          "complete"
        ],
        [
          "15 December 2026",
          "Nose cone and electronics sled",
          "Manufactured the printed nose cone and removable electronics sled, installed the ESP32-CAM and checked the physical fit on the existing airframe. Electrical and flight validation remain outstanding.",
          "complete"
        ],
        [
          "15 December 2026",
          "Motor mount prototype",
          "Produced the first physical motor mount prototype and carried out an initial fit check. Detailed design information and validation results are not yet available.",
          "progress"
        ],
        [
          "Next",
          "Integration and validation",
          "Complete outstanding development work and arrange appropriate pre-flight inspection and validation. V2 has not yet flown.",
          "planned"
        ]
      ]
    }
  ],
  "gearbox": [
    {
      "title": "Design and manufacturing timeline",
      "intro": "Semester 2 · weeks 7–12",
      "events": [
        [
          "Week 7",
          "Initial design",
          "Began developing the gearbox concept and overall design.",
          "complete"
        ],
        [
          "Week 8",
          "CAD and shaft manufacture",
          "Developed the SolidWorks transmission layout and designed the 6061 aluminium intermediate shaft, carrying two gears and supported by two bearings. Began shaft manufacture; two attempts failed.",
          "iteration"
        ],
        [
          "Week 9",
          "Housing design",
          "Developed the gearbox housing around the transmission layout. Tested the early assembly for fit, component interference and clearance before further optimisation.",
          "complete"
        ],
        [
          "Week 10",
          "Optimisation",
          "Refined the gearbox design against the project constraints.",
          "complete"
        ],
        [
          "Week 11",
          "Redesign and finalisation",
          "After the initial bearing choice proved unsuitable, I revised the shaft arrangement and reworked the input and output shafts before finalising the design for demonstration.",
          "iteration"
        ],
        [
          "Week 12",
          "Final demonstration",
          "Presented the gearbox; the project ranked best overall when weight, volume and cost were considered together.",
          "complete"
        ]
      ]
    }
  ],
  "mirage": [
    {
      "title": "From concept to physical aircraft",
      "intro": "October–December 2026",
      "events": [
        [
          "29 October 2026",
          "Initial concept",
          "Sketched the initial Mirage-inspired aircraft design and developed the first layout.",
          "complete"
        ],
        [
          "Early November 2026",
          "CAD development",
          "Developed the segmented delta wing, forward canards, vertical fin and modular fuselage in CAD as an independent aerospace design project.",
          "complete"
        ],
        [
          "December 2026",
          "Single-job manufacturing",
          "Printed the airframe structural components together in a single FDM print job, then began assembling the modular fuselage, delta wings and forward control surfaces.",
          "complete"
        ],
        [
          "December 2026",
          "Nose failure and redesign",
          "The thin printed nose snapped during motor installation. I increased the nose thickness in CAD and reprinted the affected part to improve robustness during assembly.",
          "iteration"
        ],
        [
          "7 December 2026",
          "First physical assembly",
          "Completed the first physical airframe assembly, incorporating propulsion and radio-control electronics. Flight performance has not yet been demonstrated.",
          "complete"
        ],
        [
          "8 December 2026",
          "Aerodynamic design validation — CFD",
          "Used SOLIDWORKS Flow Simulation to assess the aerodynamic design, comparing the initial CFD case with a 10° angle-of-attack case. Examined surface pressure distributions, airflow trajectories and force and torque components to identify aerodynamic behaviour and inform further testing. All three reported goals for the 10° case met their convergence criteria. This is a numerical assessment; physical flight validation and mesh independence remain outstanding.",
          "complete"
        ],
        [
          "12 December 2026",
          "Flaperon installation and movement check",
          "Installed the flaperons on the delta wing and checked their movement. Both control surfaces move well during ground checks. Flight performance remains untested.",
          "complete"
        ],
        [
          "14 December 2026",
          "Development temporarily on hold",
          "The assembled airframe remains unflown. Further progress is paused until the battery connection arrangement is resolved, the existing flight computer software is revised, and the centre of pressure (CoP) and centre of gravity (CoG) are assessed.",
          "paused"
        ],
        [
          "Next",
          "Pre-flight preparation",
          "Complete the outstanding electrical, flight-control and stability work, and develop a suitable landing arrangement before initial flight testing. The 120 km/h propeller-powered design target and future 70 mm EDF concept remain unvalidated.",
          "planned"
        ]
      ]
    }
  ],
  "warman": [
    {
      "title": "12-week design and integration process",
      "intro": "Team project · individual design, mechanical fabrication, electronics and software",
      "events": [
        [
          "Week 1",
          "Individual concept design",
          "Developed my own CAD concept with a mobile chassis, hopper and multi-link gripper, exploring packaging, assembly interfaces and mechanism layout.",
          "complete"
        ],
        [
          "Week 2",
          "Team concept selection",
          "Selected a teammate’s concept as the basis for the team machine.",
          "complete"
        ],
        [
          "Week 3",
          "Fabrication and basic electronics",
          "Began laser-cutting parts and developing the initial electronics.",
          "complete"
        ],
        [
          "Week 4",
          "Mechanism development",
          "Developed the mechanisms further, introduced gears and identified component constraints. Trialled printed materials for stronger, lighter parts.",
          "iteration"
        ],
        [
          "Week 5",
          "First working arm",
          "Completed one functional arm. Identified the need for a second arm and a platform to deliver balls to the centre.",
          "complete"
        ],
        [
          "Week 6",
          "Mini demonstration",
          "Discovered that table dimensions varied between randomly assigned stations, so the arms needed to be adjustable.",
          "iteration"
        ],
        [
          "Week 7",
          "Rapid redesign",
          "Accelerated electronics development and revised the CAD. Manufacturing was disrupted by a nozzle failure and unspooled filament; we recovered from both setbacks and continued fabricating components.",
          "iteration"
        ],
        [
          "Week 8",
          "Electronics setbacks",
          "Three Arduinos failed during development following simple mistakes.",
          "iteration"
        ],
        [
          "Week 9",
          "Veroboard and software",
          "I developed the Veroboard layout and worked with one teammate on Arduino motor-control software in C, coordinating multiple actuators within the available electrical limits.",
          "complete"
        ],
        [
          "Week 10",
          "System integration",
          "Continued Veroboard and software development while the team finalised the housing, arms and extendable arm mechanisms.",
          "complete"
        ],
        [
          "Week 11",
          "Testing",
          "Tested the integrated machine ahead of the final demonstration.",
          "complete"
        ],
        [
          "Week 12",
          "Failure recovery and demonstration",
          "Electronics failed shortly before the demonstration. Reverted to the Week 6 electronics design, restored functionality and successfully completed the demonstration.",
          "iteration"
        ]
      ]
    }
  ],
  "rc-car": [
    {
      "title": "Prototype development and redesign",
      "intro": "August–December 2026",
      "events": [
        [
          "August 2026",
          "First prototype failure",
          "The first black 3D-printed chassis used a custom gearbox and servo steering. It performed poorly, requiring a complete restart of the CAD.",
          "iteration"
        ],
        [
          "September 2026",
          "New CAD architecture",
          "Developed the replacement vehicle in CAD, working through gear ratios, centre distances, shaft alignment, printed supports and mounts to manage gear-mesh losses.",
          "complete"
        ],
        [
          "October 2026",
          "Design finalisation and print trials",
          "Finalised the new CAD and began printing components for testing.",
          "complete"
        ],
        [
          "Late October 2026",
          "First assembly of the revised design",
          "The assembled prototype had excessive movement and insufficient clearance. Revised components to address backlash, stiffness and alignment.",
          "iteration"
        ],
        [
          "December 2026",
          "V2.1 steering and vibration iteration",
          "Following drivetrain bench tests, assembled V2.1 with a printed geartrain, rear axle, motor mount, servo steering and battery and ESC mounts. The steering underperformed; I redesigned the front steering kinematics and addressed the initial motor vibration issues. This led to the V2.2 steering revision.",
          "iteration"
        ],
        [
          "7 December 2026",
          "V2.2 steering bench test",
          "Assembled the revised front steering linkage and bench-tested its movement. The latest iteration is showing promising results following the earlier steering problems. At this stage the remaining wheels had yet to be printed before full vehicle testing.",
          "complete"
        ],
        [
          "11 December 2026",
          "Integrated vehicle bench test",
          "Tested the assembled V2.2 vehicle on the bench before its first driving trials.",
          "complete"
        ],
        [
          "12 December 2026",
          "First drift tests",
          "Performed initial remote-controlled drift tests with the assembled V2.2 car, demonstrating integrated propulsion and steering and exploring traction and handling.",
          "complete"
        ],
        [
          "14 December 2026",
          "V2.2 driving trials and failure analysis",
          "Further driving trials confirmed that the car is enjoyable to drift, but the rigid PLA tyres provide insufficient traction for higher-speed driving. Persistent vibration caused nuts and screws to loosen during operation, with a steering fastener coming loose after approximately two minutes of driving.",
          "iteration"
        ],
        [
          "15 December 2026",
          "Camera and ultrasonic sensor integration",
          "Designed and printed a front-mounted bracket for the ESP32-CAM and ultrasonic distance sensor, then fitted the bracket and electronics to the chassis.",
          "complete"
        ],
        [
          "15 December 2026",
          "Computer vision and distance-sensor testing",
          "Started testing a live camera-based computer vision interface alongside ultrasonic distance readings. Autonomous driving performance has not yet been validated.",
          "progress"
        ],
        [
          "Next",
          "Traction, reliability and sensor testing",
          "Switch to TPU tyres, address vibration-related fastener loosening and steering reliability, and continue controlled sensor and software testing. The 50 km/h target has not yet been verified.",
          "planned"
        ]
      ]
    }
  ],
  "quadruped": [
    {
      "title": "Development of the quadruped",
      "intro": "February–August 2026",
      "events": [
        [
          "February 2026",
          "Project started",
          "Began developing the quadruped robot concept.",
          "complete"
        ],
        [
          "Late July 2026",
          "First physical version",
          "Manufactured and assembled the main components of the initial version.",
          "complete"
        ],
        [
          "Late July / early August 2026",
          "V2 and animal-inspired behaviour",
          "Developed V2 around eight MG90S servos providing independent hip and knee movement, with an ESP32-C3 coordinating gait behaviour. Improved sensor placement and cable routing to support obstacle detection and future autonomous behaviour.",
          "iteration"
        ],
        [
          "Early August 2026",
          "COMPAC demonstration preparation",
          "Spent approximately 30 hours across two days preparing a working prototype and software for the requested demonstration. Calibrated servo centres and travel limits and developed coordinated gait sequences while addressing mechanical interference and power distribution.",
          "complete"
        ],
        [
          "Current",
          "Development paused",
          "No substantial development since the interview; further work is constrained by the cost of additional hardware.",
          "paused"
        ]
      ]
    }
  ],
  "robotic-arm": [
    {
      "title": "One-day design and build",
      "intro": "A rapid prototyping exercise rather than a multi-week project.",
      "events": [
        [
          "Day 1",
          "CAD design",
          "Designed the rotating base, geared joints and geared two-finger gripper around MG90S servos, fitting all printed parts on one build plate.",
          "complete"
        ],
        [
          "Day 1",
          "Printing",
          "Fabricated the arm components in a single build-plate run.",
          "complete"
        ],
        [
          "Day 1",
          "Assembly",
          "Assembled the printed parts and MG90S servos.",
          "complete"
        ],
        [
          "Day 1",
          "Testing",
          "Connected the controls and carried out bench demonstrations of the arm.",
          "complete"
        ]
      ]
    }
  ],
  "electronics": [
    {
      "title": "Modular control board development",
      "intro": "Warman project · weeks 9–12 · my electronics contribution",
      "events": [
        [
          "Week 9",
          "Modular Veroboard concept",
          "Designed a single serviceable Veroboard integrating an Arduino Uno, two motor-driver modules, a regulated 5 V buck converter and removable connectors, replacing a larger loose-wiring arrangement.",
          "complete"
        ],
        [
          "Week 10",
          "Soldering and layout iteration",
          "Organised signal routing and power distribution, soldered interconnections and checked physical clearances. Several board attempts failed due to clearance and alignment issues.",
          "iteration"
        ],
        [
          "Week 11",
          "Functional board and testing",
          "Completed the compact board and tested it through continuity checks and fault isolation. It was functioning at this stage, with improved service access.",
          "complete"
        ],
        [
          "Week 12 · Tuesday",
          "System-wide electronics failure",
          "Two days before the competition, the electronics failed. Reverted to the earlier Veroboard and replaced the Arduino, motors, motor drivers and other affected electronics.",
          "iteration"
        ],
        [
          "Week 12 · competition day",
          "Successful recovery",
          "Restored the machine to working condition and successfully completed the demonstration.",
          "complete"
        ]
      ]
    }
  ],
  "pencil-plotter": [
    {
      "title": "Design and development timeline",
      "intro": "CAD complete; physical prototype pending.",
      "events": [
        [
          "Late September 2026",
          "CAD design",
          "Developed the pencil plotter CAD assembly.",
          "complete"
        ],
        [
          "Current",
          "Fabrication deferred",
          "Physical parts have not yet been manufactured, partly due to ongoing 3D printer reliability problems.",
          "paused"
        ],
        [
          "Next",
          "Physical prototype",
          "Manufacture and assemble the parts once printing is reliable, then test plotting on paper.",
          "planned"
        ]
      ]
    }
  ],
  "injection-moulding": [
    {
      "title": "Tooling, moulding and fit evaluation",
      "intro": "University manufacturing exercise · sequence based on project photographs; dates not supplied.",
      "events": [
        [
          "Design",
          "Tethered cap and tooling",
          "Developed a tethered milk-bottle cap with a flexible connection between the cap and retaining ring. Two-part printed tooling has circular cavities and locating features for moulding and demoulding.",
          "complete"
        ],
        [
          "Analysis",
          "Flow analysis",
          "The fill-time simulation predicts a maximum fill time of approximately 6.67 seconds, with the retaining ring filling last. This is a simulation result, not a measured production cycle time.",
          "complete"
        ],
        [
          "Moulding trials",
          "Injection and demoulding",
          "Moulded the cap and retaining ring. Initial trials showed flash around the parting line, indicating excess polymer outside the intended cavity; the photographs alone do not establish the root cause.",
          "iteration"
        ],
        [
          "Finishing and fit",
          "Prototype fit and liquid-flow test",
          "Removed the cap from the mould and checked its fit on the milk bottle. Tested the fitted cap over a sink to assess whether liquid escaped. The test is qualitative; leakage rate and durability have not been quantified.",
          "complete"
        ]
      ]
    }
  ]
};
  const slug = location.pathname.split('/').pop().replace(/\.html$/, '');
  const timelinePhotos = {
  "warman": {
    "Week 3": [
      [
        "warman-gripper-first-layer.webp",
        "First-layer toolpath for the geared gripper jaw."
      ],
      [
        "warman-gripper-infill.webp",
        "Gripper jaw during printing, with infill exposed."
      ],
      [
        "warman-gripper-printed.webp",
        "Printed gripper jaws, spacers and mounting component on the build plate."
      ],
      [
        "warman-motor-driver-wiring.webp",
        "Early soldered motor-driver connections."
      ],
      [
        "development-124317.mp4",
        "Printing geared components during fabrication."
      ]
    ],
    "Week 4": [
      [
        "warman-gripper-prototype.webp",
        "Early servo-driven gripper with printed and laser-cut components."
      ],
      [
        "warman-arm-printing.webp",
        "FDM manufacture of arm link components."
      ],
      [
        "warman-gear-mechanism.webp",
        "Motor, spur gears, supports and paired arm links during assembly."
      ],
      [
        "warman-print-failure.webp",
        "An unsuccessful print during component fabrication."
      ],
      [
        "development-124213.mp4",
        "Early gripper actuation bench test."
      ],
      [
        "development-124252.mp4",
        "Gripper and servo mechanism under bench testing."
      ],
      [
        "development-124517.mp4",
        "Close-up of the geared arm and gripper mechanism."
      ]
    ],
    "Week 5": [
      [
        "warman-arm-assembly.webp",
        "Arm and gripper assembly during mechanical and electrical integration."
      ],
      [
        "warman-ball-grip-test.webp",
        "Gripper holding a tennis ball during a functional test."
      ],
      [
        "development-124349.mp4",
        "Arm and ball-handling mechanism on the test table."
      ],
      [
        "development-124409.mp4",
        "Early ball handling and mechanism adjustments."
      ],
      [
        "development-124732.mp4",
        "Arm mechanism travel test."
      ],
      [
        "development-124820.mp4",
        "Gripper and ball transfer test."
      ]
    ],
    "Week 6": [
      [
        "warman-dual-arm-test.webp",
        "Two-arm system with ball fixtures and central delivery structure on a test table."
      ],
      [
        "development-124901.mp4",
        "Close-up of an arm mechanism during adjustment."
      ],
      [
        "development-124944.mp4",
        "Prototype ball-handling test on the project table."
      ],
      [
        "development-125013.mp4",
        "Further prototype testing at the project table."
      ]
    ],
    "Week 7": [
      [
        "warman-print-defect.webp",
        "Local print defect highlighted during fabrication."
      ],
      [
        "warman-nozzle-setback.webp",
        "Failed printer nozzle during manufacturing; recovered and continued fabrication."
      ],
      [
        "warman-filament-setback.webp",
        "Unspooled filament caused a manufacturing setback, which we recovered from."
      ],
      [
        "development-125055.mp4",
        "Arm and ball-handling mechanism during workshop development."
      ]
    ],
    "Week 9": [
      [
        "warman-board-layout.webp",
        "Larger modular board with socket headers positioned for assembly."
      ]
    ],
    "Week 10": [
      [
        "warman-board-interconnects.webp",
        "Progressive wiring of the modular board and its removable connectors."
      ],
      [
        "warman-board-wiring-final.webp",
        "Modular board with power and signal wiring installed."
      ],
      [
        "warman-arduino-integration.webp",
        "Arduino and modular board positioned inside the laser-cut chassis."
      ],
      [
        "warman-motor-integration.webp",
        "Wiring integration beside the geared arm drive."
      ],
      [
        "warman-dual-arm-integrated.webp",
        "Integrated dual-arm prototype with central delivery structure."
      ]
    ],
    "Week 11": [
      [
        "warman-board-enclosure.webp",
        "Arduino, motor drivers and power module in the printed electronics enclosure."
      ],
      [
        "development-125107.mp4",
        "Integrated dual-arm machine undergoing table testing."
      ],
      [
        "development-125147.mp4",
        "Integrated machine and ball-handling test."
      ]
    ],
    "Week 12": [
      [
        "warman-final-prototype.webp",
        "Completed Warman prototype at the end of the project."
      ],
      [
        "warman-team.webp",
        "The team with the completed Warman machine."
      ]
    ]
  },
  "electronics": {
    "Week 9": [
      [
        "warman-board-headers-top.webp",
        "Initial small Veroboard with pin headers."
      ],
      [
        "warman-board-headers-bottom.webp",
        "Soldered underside of the small Veroboard."
      ],
      [
        "warman-board-layout.webp",
        "Larger modular board with socket headers positioned for assembly."
      ]
    ],
    "Week 10": [
      [
        "warman-board-power-module.webp",
        "Power module and initial wiring installed on the modular board."
      ],
      [
        "warman-board-interconnects.webp",
        "Progressive wiring of the modular board and its removable connectors."
      ],
      [
        "warman-board-wiring-final.webp",
        "Modular board with power and signal wiring installed."
      ],
      [
        "warman-arduino-integration.webp",
        "Arduino and modular board positioned inside the laser-cut chassis."
      ],
      [
        "warman-motor-integration.webp",
        "Wiring integration beside the geared arm drive."
      ]
    ],
    "Week 11": [
      [
        "warman-board-enclosure.webp",
        "Arduino, motor drivers and power module in the printed electronics enclosure."
      ]
    ],
    "Week 12 · competition day": [
      [
        "warman-final-prototype.webp",
        "Completed Warman prototype at the end of the project."
      ]
    ]
  },
  "quadruped": {
    "Late July 2026": [
      [
        "dog-chassis.webp",
        "Printed quadruped chassis and enclosure components."
      ],
      [
        "dog-leg-assembly.webp",
        "Partially assembled servo-actuated legs and front sensor mounting area."
      ]
    ],
    "Late July / early August 2026": [
      [
        "dog-ultrasonic.webp",
        "Ultrasonic sensor and servo installation on the quadruped chassis."
      ],
      [
        "dog-wired-prototype.webp",
        "Quadruped with ultrasonic sensor and external wiring."
      ],
      [
        "dog-servo-wiring.webp",
        "Underside showing servo wiring and breadboard connections."
      ],
      [
        "development-125316.mp4",
        "Quadruped bench setup and manual support during testing."
      ],
      [
        "development-125331.mp4",
        "Quadruped sensor and electronics bench test."
      ]
    ],
    "Early August 2026": [
      [
        "dog-control-bench.webp",
        "Bench setup during electronics and software development."
      ],
      [
        "dog-standing.webp",
        "Standing quadruped with on-board electronics and exposed wiring."
      ],
      [
        "gearbox-transmission-cad.webp",
        "Quadruped with ultrasonic sensing and additional sensor modules."
      ],
      [
        "development-125339.mp4",
        "Quadruped wiring and electronics during development."
      ],
      [
        "development-125530.mp4",
        "Quadruped control and movement test at the workbench."
      ],
      [
        "development-125631.mp4",
        "Quadruped floor test with external connections."
      ]
    ]
  },
  "injection-moulding": {
    "Design": [
      [
        "mould-tooling.webp",
        "Two-part printed mould tooling with alignment features and circular cavities."
      ]
    ],
    "Moulding trials": [
      [
        "mould-flash.webp",
        "Moulded cap and tether with visible excess material around the parting line."
      ],
      [
        "mould-demoulding.webp",
        "Opening the mould and removing the part, with visible flash."
      ]
    ],
    "Finishing and fit": [
      [
        "mould-cap.webp",
        "Demoulded tethered bottle-cap prototype."
      ],
      [
        "mould-fit-check.webp",
        "Fit check of the cap and retaining ring on a milk bottle."
      ],
      [
        "mould-fitted-cap.webp",
        "Tethered cap fitted to the bottle neck."
      ],
      [
        "development-125212.mp4",
        "Qualitative liquid-flow and leakage test of the fitted milk-bottle cap over a sink."
      ]
    ],
    "Analysis": [
      [
        "mould-flow-analysis.webp",
        "Simulated fill-time distribution: predicted maximum approximately 6.67 s; the tether ring fills last."
      ]
    ]
  },
  "rc-car": {
    "August 2026": [
      [
        "car-v1-parts.webp",
        "Black chassis and disassembled printed drivetrain parts."
      ],
      [
        "car-v1-steering-detail.webp",
        "Early steering and chassis geometry detail."
      ],
      [
        "car-v1-chassis.webp",
        "Early segmented chassis and linkage assembly."
      ],
      [
        "car-v1-differential.webp",
        "Printed bevel-gear differential assembly."
      ],
      [
        "car-v1-drivetrain.webp",
        "Early drivetrain and motor installed in the chassis."
      ]
    ],
    "September 2026": [
      [
        "car-v2-cad.webp",
        "CAD assembly showing wheel, drivetrain and steering packaging."
      ]
    ],
    "December 2026": [
      [
        "car-v21-parts.webp",
        "Printed components for the V2.1 chassis and steering assembly."
      ],
      [
        "rc-car-v2-chassis-dec.webp",
        "V2.1 chassis with printed drivetrain, battery and ESC."
      ],
      [
        "rc-car-v2-steering-dec.webp",
        "V2.1 front steering mechanism before redesign."
      ],
      [
        "car-v21-steering-review.webp",
        "V2.1 steering and chassis during prototype review."
      ]
    ],
    "Integrated vehicle bench test": [
      [
        "rc-car-v22-bench-dec11.mp4",
        "Integrated benchtop test · 11 December 2026."
      ]
    ],
    "First drift tests": [
      [
        "rc-car-v22-driving-dec12.webp",
        "Assembled V2.2 chassis with wheels, wings, drivetrain and control electronics."
      ],
      [
        "rc-car-v22-drive-dec12-1.mp4",
        "Initial drift test · run 1."
      ],
      [
        "rc-car-v22-drive-dec12-2.mp4",
        "Initial drift test · run 2."
      ]
    ],
    "V2.2 driving trials and failure analysis": [
      [
        "rc-car-v22-drive-dec14-1.mp4",
        "Driveway driving and drift trial · 14 December 2026."
      ]
    ],
    "V2.2 steering bench test": [
      [
        "rc-car-v22-steering.webp",
        "V2.2 chassis with the revised front steering assembly."
      ],
      [
        "rc-car-v22-steering.mp4",
        "Bench demonstration of the revised steering linkage."
      ]
    ],
    "Camera and ultrasonic sensor integration": [
      [
        "photos/rc-car-sensor-bracket-dec15.webp",
        "Printed front sensor bracket before electronics installation."
      ],
      [
        "photos/rc-car-ultrasonic-fit-dec15.webp",
        "Ultrasonic sensor fitted to the bracket."
      ],
      [
        "photos/rc-car-bracket-installed-dec15.webp",
        "Sensor bracket mounted on the front of the chassis."
      ],
      [
        "photos/rc-car-sensors-overhead-dec15.webp",
        "Assembled vehicle with prototype sensor wiring."
      ],
      [
        "videos/rc-car-sensor-bracket-demo-dec15.mp4",
        "Sensor bracket and electronics demonstration."
      ]
    ],
    "Computer vision and distance-sensor testing": [
      [
        "videos/rc-car-vision-preview-dec15.mp4",
        "Early live computer vision and distance-sensor preview."
      ]
    ]
  },
  "gearbox": {
    "Week 8": [
      [
        "dog-sensor-stack.webp",
        "SolidWorks transmission assembly showing gears and shaft arrangement."
      ],
      [
        "gearbox-shaft-drawing.webp",
        "Dimensioned 6061 aluminium middle-shaft engineering drawing."
      ]
    ],
    "Week 9": [
      [
        "gearbox-housing-prototype.webp",
        "Printed gearbox housing with bearing and shaft openings."
      ],
      [
        "development-125718.mp4",
        "Early housing development: trial assembly to check fit, clearances and component interference."
      ]
    ]
  },
  "robotic-arm": {
    "Printing": [
      [
        "arm-printed-components.webp",
        "Printed base, gears, links and gripper components."
      ]
    ],
    "Assembly": [
      [
        "arm-base-assembly.webp",
        "Initial base assembly and mounting structure."
      ],
      [
        "arm-servo-installation.webp",
        "Servo installation in the base and upright."
      ],
      [
        "arm-assembled.webp",
        "Assembled geared robotic arm and gripper."
      ]
    ],
    "Testing": [
      [
        "arm-control-wiring.webp",
        "Arm connected to a breadboard and control wiring."
      ],
      [
        "arm-final.webp",
        "Completed arm showing servos, gearing and gripper."
      ],
      [
        "development-125728.mp4",
        "Robotic arm and gripper bench demonstration."
      ],
      [
        "development-125749.mp4",
        "Robotic arm connected to the control setup during a demonstration."
      ]
    ]
  },
  "mirage": {
    "Single-job manufacturing": [
      [
        "mirage-parts-dec.webp",
        "Printed wing and fuselage components before assembly."
      ],
      [
        "mirage-print-dec.mp4",
        "Time-lapse of the airframe components printed in one job."
      ]
    ],
    "Nose failure and redesign": [
      [
        "mirage-motor-dec.webp",
        "Motor mounting area during assembly and redesign."
      ]
    ],
    "First physical assembly": [
      [
        "mirage-wing-dec.webp",
        "Delta wing and central fuselage during assembly."
      ],
      [
        "mirage-assembled-dec.webp",
        "Aircraft during propulsion and control electronics integration."
      ]
    ],
    "Flaperon installation and movement check": [
      [
        "mirage-assembled-dec12.webp",
        "Installed flaperons and wing-mounted servos; movement checked on the ground."
      ]
    ],
    "Aerodynamic design validation — CFD": [
      [
        "mirage-cfd-10deg-bottom.webp",
        "10° angle of attack — underside pressure distribution."
      ],
      [
        "mirage-cfd-10deg-back.webp",
        "10° angle of attack — rear view of the simulated airflow."
      ],
      [
        "mirage-cfd-10deg-side.webp",
        "10° angle of attack — side view of pressure contours and flow trajectories."
      ]
    ]
  },
  "level-one-rocket": {
    "1 November 2026": [
      [
        "rocket-on-rail.webp",
        "Original rocket on the launch rail before flight."
      ]
    ],
    "Onboard electronics acquired": [
      [
        "rocket-v2-esp32-cam-dec14.webp",
        "ESP32-CAM acquired for the V2 electronics development · 14 December 2026."
      ]
    ],
    "Nose cone and electronics sled": [
      [
        "photos/rocket-v2-sled-dec15.webp",
        "Removable electronics sled with ESP32-CAM installed."
      ],
      [
        "photos/rocket-v2-nose-dec15.webp",
        "Printed nose cone with side camera opening."
      ],
      [
        "photos/rocket-v2-nose-fit-dec15.webp",
        "Initial nose cone fit on the existing airframe."
      ]
    ],
    "Motor mount prototype": [
      [
        "photos/rocket-v2-motor-mount-dec15.webp",
        "Physical motor mount prototype."
      ],
      [
        "photos/rocket-v2-motor-fit-dec15.webp",
        "Initial fit check."
      ]
    ]
  },
  "pencil-plotter": {
    "CAD design": [
      [
        "pencil-plotter-pen-up.webp",
        "Existing CAD render of the pencil plotter in its pen-up configuration. Physical fabrication is still pending."
      ]
    ]
  }
};
  const groups = timelines[slug];
  const anchor = document.querySelector('.case-next');
  if (!groups || !anchor || document.getElementById('engineering-timeline')) return;
  const css = document.createElement('style');
  css.textContent = `
    .engineering-timeline {padding-block: clamp(2.5rem,6vw,5rem);border-top:1px solid #292929}
    .engineering-timeline .timeline-kicker {display:block;color:#ff742e;letter-spacing:.12em;font-size:.72rem;font-weight:650;margin-bottom:.65rem}
    .engineering-timeline h2 {font-size:clamp(1.8rem,4vw,2.75rem);letter-spacing:-.045em;line-height:1.15;margin:0 0 .8rem}
    .engineering-timeline .timeline-group {margin-top:2rem}
    .engineering-timeline h3 {font-size:clamp(1.15rem,2.5vw,1.5rem);line-height:1.25;margin:0 0 .4rem}
    .engineering-timeline .timeline-intro {color:#b0b0b0;font-size:.9rem;margin:0 0 1.4rem;line-height:1.55}
    .engineering-timeline ol {list-style:none;padding:0;margin:0 0 0 .4rem;border-left:1px solid #494949}
    .engineering-timeline li {position:relative;display:grid;grid-template-columns:minmax(7rem,10rem) minmax(0,1fr);align-items:start;gap:1.4rem;padding:0 0 2.2rem 1.6rem}
    .engineering-timeline li:last-child {padding-bottom:.2rem}
    .engineering-timeline li::before {content:'';width:.65rem;height:.65rem;border:2px solid #ff742e;border-radius:50%;background:#ff742e;position:absolute;left:-.42rem;top:.3rem;box-sizing:border-box;box-shadow:0 0 0 4px #080808}
    .engineering-timeline li[data-state=planned]::before,.engineering-timeline li[data-state=paused]::before {background:#080808;border-color:#929292}
    .engineering-timeline li[data-state=progress]::before {background:#080808}
    .engineering-timeline .timeline-date {font-size:.82rem;font-weight:650;color:#e0e0e0;line-height:1.6}
    .engineering-timeline .timeline-state {display:block;font-size:.66rem;letter-spacing:.08em;text-transform:uppercase;color:#aaa;margin-top:.25rem}
    .engineering-timeline li[data-state=iteration] .timeline-state,.engineering-timeline li[data-state=progress] .timeline-state {color:#ff9c6e}
    .engineering-timeline h4 {font-size:1.05rem;line-height:1.35;margin:0 0 .3rem;font-weight:650}
    .engineering-timeline li p {color:#bcbcbc;font-size:.92rem;line-height:1.65;margin:0}
    .engineering-timeline .timeline-photos {display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,13rem),1fr));gap:1rem;margin-top:1rem;align-items:start}
    .engineering-timeline .timeline-photos figure {margin:0;min-width:0}
    .engineering-timeline .timeline-photos a {display:block;overflow:hidden;border:1px solid #333;border-radius:4px}
    .engineering-timeline .timeline-photos a:focus-visible {outline:2px solid #ff742e;outline-offset:3px}
    .engineering-timeline .timeline-photos img {display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain;background:#141414}
    .engineering-timeline .timeline-photos figcaption {font-size:.76rem;line-height:1.45;color:#aaa;margin-top:.4rem}
    .engineering-timeline .timeline-detail {min-width:0}
    .engineering-timeline .timeline-video video {display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:#141414;border:1px solid #333;border-radius:4px}
    .engineering-timeline .timeline-photos figure {display:flex;flex-direction:column;align-self:start}
    @media(min-width:1000px){.engineering-timeline .timeline-photos {grid-template-columns:repeat(auto-fill,minmax(12rem,1fr))}}
    @media(max-width:600px){.engineering-timeline li {grid-template-columns:minmax(0,1fr);gap:.4rem;padding-left:1.25rem}.engineering-timeline .timeline-state {display:inline;margin:0 0 0 .7rem}}
  `;
  document.head.append(css);
  const make = (tag, cls, text) => {const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
  const section=make('section','shell engineering-timeline');section.id='engineering-timeline';section.setAttribute('aria-labelledby','engineering-timeline-title');
  section.append(make('span','timeline-kicker','DEVELOPMENT / ITERATION'));
  const heading=make('h2','','Engineering timeline');heading.id='engineering-timeline-title';section.append(heading);
  if(timelinePhotos[slug]) section.append(make('p','timeline-intro','Photos and videos are grouped by the related development milestone. Media dates are approximate where not confirmed. Select an image to view it at full size.'));
  const labels={complete:'Completed',iteration:'Design iteration',progress:'In progress',planned:'Planned',paused:'On hold'};
  for (const group of groups) {
    const block=make('div','timeline-group');block.append(make('h3','',group.title),make('p','timeline-intro',group.intro));
    const list=make('ol');
    for(const [date,title,description,state] of group.events){
      const item=make('li');item.dataset.state=state;
      const when=make('div','timeline-date',date);when.append(make('span','timeline-state',labels[state]));
      const detail=make('div','timeline-detail');detail.append(make('h4','',title),make('p','',description));
      const photos=timelinePhotos[slug]?.[title] ?? timelinePhotos[slug]?.[date];
      if(photos?.length){
        const grid=make('div','timeline-photos');
        for(const [file,caption] of photos){
          const figure=make('figure');
          const mediaPath = (name) => name.includes('/') ? name : ({"rc-car-v22-drive-dec14-1.mp4":"videos/rc-car-v22-drive-dec14-1.mp4","rc-car-v22-drive-dec14-1.webp":"photos/rc-car-v22-drive-dec14-1.webp","rocket-v2-esp32-cam-dec14.webp":"photos/rocket-v2-esp32-cam-dec14.webp","rc-car-v22-drive-dec14-2.mp4":"videos/rc-car-v22-drive-dec14-2.mp4","rc-car-v22-drive-dec14-2.webp":"photos/rc-car-v22-drive-dec14-2.webp","rc-car-v22-driving-dec12.webp":"photos/rc-car-v22-driving-dec12.webp","rc-car-v22-bench-dec11.mp4":"videos/rc-car-v22-bench-dec11.mp4","rc-car-v22-drive-dec12-1.mp4":"videos/rc-car-v22-drive-dec12-1.mp4","rc-car-v22-drive-dec12-2.mp4":"videos/rc-car-v22-drive-dec12-2.mp4","mirage-assembled-dec12.webp":"photos/mirage-assembled-dec12.webp","mirage-cfd-10deg-bottom.webp":"photos/mirage-cfd-10deg-bottom.webp","mirage-cfd-10deg-back.webp":"photos/mirage-cfd-10deg-back.webp","mirage-cfd-10deg-side.webp":"photos/mirage-cfd-10deg-side.webp","rc-car-v22-steering.webp":"photos/rc-car-v22-steering.webp","rc-car-v22-steering.mp4":"videos/rc-car-v22-steering.mp4","arm-assembled.webp":"photos/arm-assembled.webp","arm-base-assembly.webp":"photos/arm-base-assembly.webp","arm-control-wiring.webp":"photos/arm-control-wiring.webp","arm-final.webp":"photos/arm-final.webp","arm-printed-components.webp":"photos/arm-printed-components.webp","arm-servo-installation.webp":"photos/arm-servo-installation.webp","car-v1-chassis.webp":"photos/car-v1-chassis.webp","car-v1-differential.webp":"photos/car-v1-differential.webp","car-v1-drivetrain.webp":"photos/car-v1-drivetrain.webp","car-v1-parts.webp":"photos/car-v1-parts.webp","car-v1-steering-detail.webp":"photos/car-v1-steering-detail.webp","car-v2-cad.webp":"photos/car-v2-cad.webp","car-v21-parts.webp":"photos/car-v21-parts.webp","car-v21-steering-review.webp":"photos/car-v21-steering-review.webp","development-124213.mp4":"videos/development-124213.mp4","development-124213.webp":"photos/development-124213.webp","development-124252.mp4":"videos/development-124252.mp4","development-124252.webp":"photos/development-124252.webp","development-124317.mp4":"videos/development-124317.mp4","development-124317.webp":"photos/development-124317.webp","development-124349.mp4":"videos/development-124349.mp4","development-124349.webp":"photos/development-124349.webp","development-124409.mp4":"videos/development-124409.mp4","development-124409.webp":"photos/development-124409.webp","development-124517.mp4":"videos/development-124517.mp4","development-124517.webp":"photos/development-124517.webp","development-124732.mp4":"videos/development-124732.mp4","development-124732.webp":"photos/development-124732.webp","development-124820.mp4":"videos/development-124820.mp4","development-124820.webp":"photos/development-124820.webp","development-124901.mp4":"videos/development-124901.mp4","development-124901.webp":"photos/development-124901.webp","development-124944.mp4":"videos/development-124944.mp4","development-124944.webp":"photos/development-124944.webp","development-125013.mp4":"videos/development-125013.mp4","development-125013.webp":"photos/development-125013.webp","development-125055.mp4":"videos/development-125055.mp4","development-125055.webp":"photos/development-125055.webp","development-125107.mp4":"videos/development-125107.mp4","development-125107.webp":"photos/development-125107.webp","development-125147.mp4":"videos/development-125147.mp4","development-125147.webp":"photos/development-125147.webp","development-125316.mp4":"videos/development-125316.mp4","development-125316.webp":"photos/development-125316.webp","development-125331.mp4":"videos/development-125331.mp4","development-125331.webp":"photos/development-125331.webp","development-125339.mp4":"videos/development-125339.mp4","development-125339.webp":"photos/development-125339.webp","development-125530.mp4":"videos/development-125530.mp4","development-125530.webp":"photos/development-125530.webp","development-125631.mp4":"videos/development-125631.mp4","development-125631.webp":"photos/development-125631.webp","development-125718.mp4":"videos/development-125718.mp4","development-125718.webp":"photos/development-125718.webp","development-125728.mp4":"videos/development-125728.mp4","development-125728.webp":"photos/development-125728.webp","development-125749.mp4":"videos/development-125749.mp4","development-125749.webp":"photos/development-125749.webp","dog-chassis.webp":"photos/dog-chassis.webp","dog-control-bench.webp":"photos/dog-control-bench.webp","dog-leg-assembly.webp":"photos/dog-leg-assembly.webp","dog-sensor-stack.webp":"photos/dog-sensor-stack.webp","dog-servo-wiring.webp":"photos/dog-servo-wiring.webp","dog-standing.webp":"photos/dog-standing.webp","dog-ultrasonic.webp":"photos/dog-ultrasonic.webp","dog-wired-prototype.webp":"photos/dog-wired-prototype.webp","gearbox-housing-prototype.webp":"photos/gearbox-housing-prototype.webp","gearbox-shaft-drawing.webp":"photos/gearbox-shaft-drawing.webp","gearbox-transmission-cad.webp":"photos/gearbox-transmission-cad.webp","mirage-assembled-dec.webp":"photos/mirage-assembled-dec.webp","mirage-motor-dec.webp":"photos/mirage-motor-dec.webp","mirage-parts-dec.webp":"photos/mirage-parts-dec.webp","mirage-print-dec.mp4":"videos/mirage-print-dec.mp4","mirage-print-dec.webp":"photos/mirage-print-dec.webp","mirage-wing-dec.webp":"photos/mirage-wing-dec.webp","mould-cap.webp":"photos/mould-cap.webp","mould-demoulding.webp":"photos/mould-demoulding.webp","mould-fit-check.webp":"photos/mould-fit-check.webp","mould-fitted-cap.webp":"photos/mould-fitted-cap.webp","mould-flash.webp":"photos/mould-flash.webp","mould-flow-analysis.webp":"photos/mould-flow-analysis.webp","mould-tooling.webp":"photos/mould-tooling.webp","rc-car-v2-chassis-dec.webp":"photos/rc-car-v2-chassis-dec.webp","rc-car-v2-steering-dec.webp":"photos/rc-car-v2-steering-dec.webp","warman-arduino-integration.webp":"photos/warman-arduino-integration.webp","warman-arm-assembly.webp":"photos/warman-arm-assembly.webp","warman-arm-printing.webp":"photos/warman-arm-printing.webp","warman-ball-grip-test.webp":"photos/warman-ball-grip-test.webp","warman-board-enclosure.webp":"photos/warman-board-enclosure.webp","warman-board-headers-bottom.webp":"photos/warman-board-headers-bottom.webp","warman-board-headers-top.webp":"photos/warman-board-headers-top.webp","warman-board-interconnects.webp":"photos/warman-board-interconnects.webp","warman-board-layout.webp":"photos/warman-board-layout.webp","warman-board-power-module.webp":"photos/warman-board-power-module.webp","warman-board-wiring-final.webp":"photos/warman-board-wiring-final.webp","warman-dual-arm-integrated.webp":"photos/warman-dual-arm-integrated.webp","warman-dual-arm-test.webp":"photos/warman-dual-arm-test.webp","warman-filament-setback.webp":"photos/warman-filament-setback.webp","warman-final-prototype.webp":"photos/warman-final-prototype.webp","warman-gear-mechanism.webp":"photos/warman-gear-mechanism.webp","warman-gripper-first-layer.webp":"photos/warman-gripper-first-layer.webp","warman-gripper-infill.webp":"photos/warman-gripper-infill.webp","warman-gripper-printed.webp":"photos/warman-gripper-printed.webp","warman-gripper-prototype.webp":"photos/warman-gripper-prototype.webp","warman-motor-driver-wiring.webp":"photos/warman-motor-driver-wiring.webp","warman-motor-integration.webp":"photos/warman-motor-integration.webp","warman-nozzle-setback.webp":"photos/warman-nozzle-setback.webp","warman-print-defect.webp":"photos/warman-print-defect.webp","warman-print-failure.webp":"photos/warman-print-failure.webp","warman-team.webp":"photos/warman-team.webp","development-125212.mp4":"videos/development-125212.mp4","development-125212.webp":"photos/development-125212.webp"})[name] || 'assets/'+name;
          const url=new URL('../'+mediaPath(file),document.baseURI).href;
          if(file.endsWith('.mp4')){
            figure.className='timeline-video';const video=make('video');video.controls=true;video.playsInline=true;video.preload='none';if(!/^rc-car-v22-(?:drive-dec12|bench-dec11)/.test(file) && !file.includes('dec15')) video.poster=new URL('../'+mediaPath(file.replace(/\.mp4$/,'.webp')),document.baseURI).href;video.src=url;video.setAttribute('aria-label',caption);figure.append(video);
          }else{
            const link=make('a');link.href=url;link.target='_blank';link.rel='noopener';
            const image=make('img');image.src=url;image.alt=caption;image.loading='lazy';image.decoding='async';link.append(image);figure.append(link);
          }
          figure.append(make('figcaption','',caption));grid.append(figure);
          if (file.startsWith('rc-car-v22-')) {
            figure.style.display='none';
            grid.style.display='none';
            fetch(url,{method:'HEAD'}).then(response=>{if(response.ok){figure.style.display='';grid.style.display='';}}).catch(()=>{});
          }
        }
        detail.append(grid);
      }
      item.append(when,detail);list.append(item);
    }
    block.append(list);section.append(block);
  }
  // Give the personal V2 build its own timeline beside the V2 design chapter.
  if (slug === 'level-one-rocket') {
    const blocks = section.querySelectorAll('.timeline-group');
    if (blocks.length > 1) {
      const v2 = make('section','shell engineering-timeline');
      v2.id = 'rocket-v2-timeline';
      v2.setAttribute('aria-labelledby','rocket-v2-timeline-title');
      v2.append(make('span','timeline-kicker','V2 / DEVELOPMENT'));
      const h = make('h2','','V2 development timeline');
      h.id = 'rocket-v2-timeline-title';
      v2.append(h);
      const block = blocks[1];
      block.querySelector('h3')?.remove();
      block.style.marginTop = '1rem';
      v2.append(block);
      const chapter = document.querySelector('.rocket-next-gen');
      if (chapter) {
        const firstCad = chapter.querySelector('.rocket-v2-cad');
        if (firstCad) firstCad.before(v2); else chapter.append(v2);
        v2.classList.remove('shell');
      } else anchor.before(v2);
      heading.textContent = 'V1 engineering timeline';
    }
  }
  // Show the physical outcome first, then the chronological engineering record.
  const main = document.getElementById('main');
  const cad = main?.querySelector(':scope > .cad-viewer');
  const hero = main?.querySelector(':scope > .case-image');
  const currentResults = {
    'gearbox': ['../assets/gearbox-workbench.webp','Physical gearbox prototype on the workbench.'],
    'mirage': ['../photos/mirage-assembled-dec12.webp','Mirage V1 · installed flaperons and ground movement check, 12 December 2026.'],
    'rc-car': ['../photos/rc-car-v22-driving-dec12.webp','V2.2 assembled vehicle · initial drift tests, 12 December 2026.']
  };
  const result = currentResults[slug];
  if (result) {
    const outcome = make('section','shell case-image');
    const fig = make('figure','case-hero-media');
    const img = make('img');
    img.src=result[0]; img.alt=result[1]; img.decoding='async';
    fig.append(img,make('figcaption','',result[1]));
    if (slug==='rc-car') {
      outcome.style.display='grid';
      outcome.style.gridTemplateColumns='repeat(auto-fit,minmax(min(100%,320px),1fr))';
      outcome.style.gap='clamp(16px,3vw,36px)';
      outcome.style.alignItems='start';
      const demo=make('figure','case-hero-media');
      const clip=make('video');
      clip.controls=true; clip.playsInline=true; clip.preload='metadata';
      clip.poster='../photos/rc-car-v22-drive-dec14-2.webp';
      clip.src='../videos/rc-car-v22-drive-dec14-2.mp4';
      clip.setAttribute('aria-label','V2.2 RC car road speed trial');
      clip.style.cssText='display:block;width:100%;height:clamp(320px,55vw,520px);object-fit:contain;background:#141414;border:1px solid var(--line)';
      demo.append(clip,make('figcaption','','Road speed trial · 14 December 2026 · estimated 20 km/h (unverified)'));
      outcome.append(demo);
    }
    outcome.append(fig);
    const after = main?.querySelector(':scope > .portfolio-facts') || main?.querySelector(':scope > .case-header');
    if(after) after.after(outcome,section); else anchor.before(outcome,section);
    // The latest outcome and historical photos are documented above and in the timeline.
    if ((slug==='rc-car' || slug==='mirage') && hero) hero.remove();
    // The December footage is now embedded at its corresponding timeline milestones.
    if (slug==='rc-car') main?.querySelector(':scope > [data-dec12-gallery]')?.remove();
  } else if (hero) {
    hero.after(section);
  } else if (cad) {
    cad.after(section);
  } else {
    const facts = main?.querySelector(':scope > .portfolio-facts') || main?.querySelector(':scope > .case-header');
    if(facts) facts.after(section); else anchor.before(section);
  }
  // Preserve the actual technical narrative in the timeline instead of repeating it.
  // Leave unrelated galleries, interactive CAD and rocket flight details intact.
  if (main && section.isConnected) {
    const consolidated = ['mirage','gearbox','warman','rc-car','injection-moulding','quadruped','robotic-arm','electronics','pencil-plotter'];
    if (consolidated.includes(slug)) {
      main.querySelectorAll(':scope > .project-story, :scope > .case-details').forEach(el=>el.remove());
    }
  }
})();

/* Contact is a normal web page; email apps are optional. */
(() => {
  const script = document.querySelector('script[src$="script.js"], script[src*="script.js?"]');
  if (!script) return;
  const contactURL = new URL('contact.html', script.src).href;
  for (const link of document.querySelectorAll('a[href^="mailto:"]:not([data-email-direct])')) {
    link.href = contactURL;
  }
  const mobile = document.getElementById('mobile-menu');
  if (mobile && !Array.from(mobile.querySelectorAll('a')).some(a => a.href === contactURL)) {
    const link = document.createElement('a');
    link.href = contactURL;
    link.textContent = 'Contact';
    mobile.append(link);
  }
  const field = document.getElementById('contact-email');
  const button = document.getElementById('copy-email');
  const status = document.getElementById('copy-status');
  if (!field || !button || !status) return;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(field.value);
        status.textContent = 'Email address copied.';
        return;
      }
      throw new Error('Clipboard unavailable');
    } catch {
      field.focus(); field.select(); field.setSelectionRange(0, field.value.length);
      status.textContent = 'Email selected. Copy it using your device’s copy command.';
    }
  });
})();
