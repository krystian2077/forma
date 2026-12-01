# Forma: 247 proposed exercises and variants

DRAFT: muscles, set types and names are proposals, NOT source-verified row by row. `*` = value missing from today's schema. Priority 1 first, 3 optional. Keys do not collide with the 163 files. Priorities: {'1': 192, '2': 51, '3': 4}; rows needing a schema decision: 37. Name/alias clashes to resolve: [('machine_t_bar_row', 'T-bar z podparciem'), ('forward_lunge', 'wykroki'), ('seal_row', 'seal row'), ('band_monster_walk', 'monster walk'), ('band_assisted_pull_up', 'podciąganie z gumą'), ('sit_up', 'brzuszki'), ('bicycle_crunch', 'rowerek'), ('outdoor_run', 'bieganie'), ('spin_bike', 'spinning'), ('outdoor_cycling', 'rower')]

## A Leg and glute machines (24)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|single_leg_extension|Prostowanie jednej nogi na maszynie|leg extension jednonóż|machine|quads||weight_reps|yes|
|1|single_leg_press|Wypychanie jednonóż na suwnicy|leg press jednonóż|machine|quads|glutes,adductors|weight_reps|yes|
|1|single_leg_seated_leg_curl|Uginanie jednej nogi siedząc na maszynie|leg curl jednonóż|machine|hamstrings|calves|weight_reps|yes|
|1|standing_leg_curl|Uginanie nogi stojąc na maszynie|standing leg curl|machine|hamstrings|calves|weight_reps|yes|
|1|pendulum_squat|Przysiad na maszynie wahadłowej|pendulum|machine|quads|glutes,adductors|weight_reps|no|
|1|belt_squat|Przysiad z pasem obciążeniowym|belt squat|machine|quads|glutes,adductors|weight_reps|no|
|1|reverse_hack_squat|Przysiad hack przodem do maszyny|reverse hack|machine|glutes|quads,adductors|weight_reps|no|
|1|v_squat|Przysiad na maszynie V|V-squat|machine|quads|glutes,adductors|weight_reps|no|
|1|horizontal_leg_press|Wypychanie nóg na suwnicy poziomej|leg press poziomy|machine|quads|glutes,adductors|weight_reps|no|
|2|vertical_leg_press|Wypychanie nóg na suwnicy pionowej|vertical leg press|machine|quads|glutes,hamstrings|weight_reps|no|
|1|leg_press_high_feet|Suwnica ze stopami wysoko|suwnica na pośladki|machine|glutes|quads,hamstrings,adductors|weight_reps|no|
|2|leg_press_wide|Suwnica w szerokim ustawieniu stóp|suwnica szeroko|machine|quads|adductors,glutes|weight_reps|no|
|1|glute_press_machine|Wypychanie nogi w tył stojąc na maszynie|glute press|machine|glutes|hamstrings,quads|weight_reps|yes|
|1|standing_hip_abduction_machine|Odwodzenie nogi stojąc na maszynie|multi-hip bok|machine|abductors|glutes|weight_reps|yes|
|2|standing_hip_adduction_machine|Przywodzenie nogi stojąc na maszynie|multi-hip do środka|machine|adductors||weight_reps|yes|
|1|lean_forward_hip_abduction|Odwodzenie nóg na maszynie w pochyleniu|odwodziciele w pochyle|machine|abductors|glutes|weight_reps|no|
|1|reverse_hyperextension|Odwrotne wyprosty bioder na maszynie|reverse hyper|machine|glutes|hamstrings,lower_back|weight_reps|no|
|1|glute_ham_raise|Wyprosty i uginanie kolan na ławce GHD|GHR|machine|hamstrings|glutes,calves|bodyweight|no|
|1|hip_extension_45|Wyprosty bioder na ławce 45 stopni|rzymska ławka na pośladki|bodyweight|glutes|hamstrings,lower_back|bodyweight|no|
|1|back_extension_machine|Prostowanie tułowia na maszynie|lower back machine|machine|lower_back|glutes|weight_reps|no|
|1|donkey_calf_raise_machine|Wspięcia na palce w pochyleniu na maszynie|ośle wspięcia|machine|calves||weight_reps|no|
|1|single_leg_press_calf_raise|Wspięcie jednonóż na suwnicy|łydka jednonóż suwnica|machine|calves||weight_reps|yes|
|2|tibialis_raise_machine|Unoszenie palców stóp na maszynie|tibia machine|machine|tibialis*||weight_reps|no|
|2|machine_hip_flexion|Unoszenie uda na maszynie|multi-hip przód|machine|hip_flexors*|quads|weight_reps|yes|

## B Upper body and core machines (18)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|incline_chest_press_machine|Wyciskanie skośne na maszynie|skos maszyna|machine|chest|shoulders_front,triceps|weight_reps|no|
|1|decline_chest_press_machine|Wyciskanie w dół na maszynie|decline press|machine|chest|triceps,shoulders_front|weight_reps|no|
|1|single_arm_chest_press_machine|Wyciskanie jednorącz na maszynie|iso chest press|machine|chest|triceps,shoulders_front|weight_reps|yes|
|1|seated_dip_machine|Pompki siedząc na maszynie|dip machine|machine|triceps|chest,shoulders_front|weight_reps|no|
|1|viking_press|Wyciskanie stojąc na maszynie dźwigniowej|viking press|machine|shoulders_front|triceps,shoulders_side|weight_reps|no|
|2|single_arm_shoulder_press_machine|Wyciskanie barkowe jednorącz na maszynie|iso barki|machine|shoulders_front|triceps,shoulders_side|weight_reps|yes|
|1|machine_high_row|Wiosłowanie z góry na maszynie|high row|machine|lats|upper_back,biceps|weight_reps|no|
|1|machine_low_row|Wiosłowanie z dołu na maszynie|low row|machine|upper_back|lats,biceps|weight_reps|no|
|1|single_arm_machine_row|Wiosłowanie jednorącz na maszynie|iso row|machine|upper_back|lats,biceps|weight_reps|yes|
|1|machine_pulldown|Ściąganie na maszynie dźwigniowej|hammer pulldown|machine|lats|biceps,upper_back|weight_reps|no|
|1|pullover_machine|Przenoszenie za głowę na maszynie|pullover maszyna|machine|lats|chest,triceps|weight_reps|no|
|1|machine_t_bar_row|Wiosłowanie T-bar z podparciem klatki|T-bar z podparciem|machine|upper_back|lats,biceps,shoulders_rear|weight_reps|no|
|2|machine_shrug|Unoszenie barków na maszynie|szrugsy maszyna|machine|traps|forearms|weight_reps|no|
|1|machine_preacher_curl|Uginanie na modlitewniku maszynowym|modlitewnik maszyna|machine|biceps|forearms|weight_reps|no|
|2|machine_overhead_triceps|Prostowanie ramion nad głową na maszynie|triceps overhead maszyna|machine|triceps||weight_reps|no|
|1|torso_rotation_machine|Skręty tułowia na maszynie|rotary torso|machine|obliques|abs|weight_reps|no|
|1|captains_chair_knee_raise|Unoszenie kolan w podporze na poręczach|krzesło kapitańskie|bodyweight|abs|obliques|reps_only|no|
|2|captains_chair_leg_raise|Unoszenie nóg w podporze na poręczach|krzesło, proste nogi|bodyweight|abs|obliques|reps_only|no|

## C Smith machine (13)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|smith_rdl|Martwy ciąg rumuński na maszynie Smitha|RDL smith|smith|hamstrings|glutes,lower_back|weight_reps|no|
|1|smith_reverse_lunge|Zakroki na maszynie Smitha|zakroki smith|smith|glutes|quads,adductors|weight_reps|yes|
|1|smith_split_squat|Przysiad w wykroku na maszynie Smitha|split squat smith|smith|quads|glutes,adductors|weight_reps|yes|
|1|smith_incline_press|Wyciskanie skośne na maszynie Smitha|skos smith|smith|chest|shoulders_front,triceps|weight_reps|no|
|1|smith_shoulder_press|Wyciskanie nad głowę na maszynie Smitha|barki smith|smith|shoulders_front|triceps,shoulders_side|weight_reps|no|
|1|smith_row|Wiosłowanie na maszynie Smitha|wiosło smith|smith|upper_back|lats,biceps|weight_reps|no|
|1|smith_calf_raise|Wspięcia na palce na maszynie Smitha|łydki smith|smith|calves||weight_reps|no|
|1|smith_single_leg_hip_thrust|Hip thrust jednonóż na maszynie Smitha|hip thrust jednonóż smith|smith|glutes|hamstrings|weight_reps|yes|
|2|smith_sumo_squat|Przysiad sumo na maszynie Smitha|sumo smith|smith|glutes|quads,adductors|weight_reps|no|
|2|smith_close_grip_press|Wyciskanie wąsko na maszynie Smitha|wąsko smith|smith|triceps|chest,shoulders_front|weight_reps|no|
|2|smith_good_morning|Skłony na maszynie Smitha|good morning smith|smith|hamstrings|glutes,lower_back|weight_reps|no|
|2|smith_shrug|Unoszenie barków na maszynie Smitha|szrugsy smith|smith|traps|forearms|weight_reps|no|
|2|smith_front_squat|Przysiad przedni na maszynie Smitha|front squat smith|smith|quads|glutes,abs|weight_reps|no|

## D Glutes and legs, free weight (32)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|barbell_glute_bridge|Unoszenie bioder leżąc ze sztangą|glute bridge sztanga|barbell|glutes|hamstrings|weight_reps|no|
|1|single_leg_hip_thrust|Hip thrust na jednej nodze|hip thrust jednonóż|bodyweight|glutes|hamstrings|bodyweight|yes|
|1|b_stance_hip_thrust|Hip thrust w pozycji B|B-stance hip thrust|barbell|glutes|hamstrings|weight_reps|yes|
|1|b_stance_rdl|Martwy ciąg rumuński w pozycji B|B-stance RDL|dumbbell|hamstrings|glutes,lower_back|weight_reps|yes|
|1|banded_hip_thrust|Hip thrust ze sztangą i gumą nad kolanami|hip thrust z gumą|barbell|glutes|abductors,hamstrings|weight_reps|no|
|1|stiff_leg_deadlift|Martwy ciąg na prawie prostych nogach|MC na prostych|barbell|hamstrings|glutes,lower_back|weight_reps|no|
|1|deficit_reverse_lunge|Zakroki z podwyższenia|deficit lunge|dumbbell|glutes|quads,adductors|weight_reps|yes|
|1|barbell_reverse_lunge|Zakroki ze sztangą|zakroki sztanga|barbell|glutes|quads,adductors|weight_reps|yes|
|1|barbell_bulgarian_split_squat|Przysiad bułgarski ze sztangą|bułgary sztanga|barbell|quads|glutes,adductors|weight_reps|yes|
|1|forward_lunge|Wykroki w przód|wykroki|dumbbell|quads|glutes,adductors|weight_reps|yes|
|1|lateral_lunge|Wykroki w bok|lateral lunge|dumbbell|quads|adductors,glutes|weight_reps|yes|
|1|cossack_squat|Przysiad kozacki|cossack|bodyweight|quads|adductors,glutes|bodyweight|yes|
|1|lateral_step_up|Wejścia bokiem na podwyższenie|step up bokiem|dumbbell|quads|glutes,abductors|weight_reps|yes|
|1|step_down|Kontrolowane zejście z podwyższenia|step down|bodyweight|quads|glutes|reps_only|yes|
|1|heel_elevated_goblet_squat|Przysiad goblet z piętami wyżej|cyclist squat|dumbbell|quads|glutes|weight_reps|no|
|1|front_foot_elevated_split_squat|Przysiad w wykroku z przednią stopą wyżej|FFE split squat|dumbbell|quads|glutes,adductors|weight_reps|yes|
|1|box_squat|Przysiad do skrzyni|box squat|barbell|quads|glutes,adductors|weight_reps|no|
|2|pause_squat|Przysiad z pauzą|siad z pauzą|barbell|quads|glutes,adductors|weight_reps|no|
|2|safety_bar_squat|Przysiad z gryfem bezpiecznym|SSB|barbell|quads|glutes,upper_back|weight_reps|no|
|2|zercher_squat|Przysiad Zerchera|zercher|barbell|quads|glutes,upper_back,abs|weight_reps|no|
|2|landmine_squat|Przysiad z półsztangą|landmine squat|barbell|quads|glutes,adductors|weight_reps|no|
|2|barbell_step_up|Wejścia na podwyższenie ze sztangą|step up sztanga|barbell|glutes|quads|weight_reps|yes|
|1|dumbbell_sumo_deadlift|Martwy ciąg sumo z hantlem|sumo hantel|dumbbell|glutes|quads,adductors,hamstrings|weight_reps|no|
|1|kettlebell_deadlift|Martwy ciąg z kettlem|KB deadlift|kettlebell|glutes|hamstrings,quads|weight_reps|no|
|2|snatch_grip_deadlift|Martwy ciąg szerokim chwytem|snatch grip|barbell|hamstrings|glutes,upper_back,lower_back|weight_reps|no|
|2|deficit_deadlift|Martwy ciąg z deficytu|deficit deadlift|barbell|glutes|hamstrings,quads,lower_back|weight_reps|no|
|1|single_leg_rdl_supported|Martwy ciąg rumuński jednonóż z podparciem|RDL jednonóż z podparciem|dumbbell|hamstrings|glutes,lower_back|weight_reps|yes|
|1|reverse_nordic|Odchylenia tułowia w klęku|reverse nordic|bodyweight|quads|abs|bodyweight|no|
|1|spanish_squat|Przysiad hiszpański z taśmą|spanish squat|band|quads|glutes|reps_only|no|
|1|single_leg_calf_raise|Wspięcie na palce jednonóż|łydka jednonóż|dumbbell|calves||weight_reps|yes|
|1|tibialis_raise|Unoszenie palców stóp przy ścianie|tibia raise|bodyweight|tibialis*||reps_only|no|
|2|feet_elevated_glute_bridge|Unoszenie bioder ze stopami na ławce|glute bridge, stopy wyżej|bodyweight|glutes|hamstrings|reps_only|no|

## E Cable (34)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|cable_diagonal_kickback|Odwodzenie nogi po skosie w tył na wyciągu|kickback po skosie|cable|glutes|abductors|weight_reps|yes|
|1|cable_rdl|Martwy ciąg rumuński na wyciągu|RDL wyciąg|cable|hamstrings|glutes,lower_back|weight_reps|no|
|1|cable_squat|Przysiad z wyciągiem|siad wyciąg|cable|quads|glutes,adductors|weight_reps|no|
|1|cable_leg_curl|Uginanie nogi na wyciągu|leg curl wyciąg|cable|hamstrings|calves|weight_reps|yes|
|1|cable_hip_flexion|Unoszenie uda na wyciągu|psoas march|cable|hip_flexors*|quads,abs|weight_reps|yes|
|1|cable_step_up|Wejścia na podwyższenie z wyciągiem|step up wyciąg|cable|glutes|quads|weight_reps|yes|
|1|cable_reverse_lunge|Zakroki z wyciągiem|zakroki wyciąg|cable|glutes|quads,adductors|weight_reps|yes|
|1|cable_chest_press|Wyciskanie na wyciągach|cable press|cable|chest|triceps,shoulders_front|weight_reps|no|
|1|high_to_low_cable_fly|Rozpiętki na wyciągu z góry|brama z góry|cable|chest|shoulders_front|weight_reps|no|
|1|lying_cable_fly|Rozpiętki na wyciągu leżąc|brama leżąc|cable|chest|shoulders_front|weight_reps|no|
|1|incline_cable_fly|Rozpiętki na wyciągu na ławce skośnej|brama skos|cable|chest|shoulders_front|weight_reps|no|
|1|single_arm_cable_fly|Rozpiętki jednorącz na wyciągu|brama jednorącz|cable|chest|shoulders_front|weight_reps|yes|
|1|neutral_grip_pulldown|Ściąganie drążka chwytem neutralnym|pulldown neutral|cable|lats|biceps,upper_back|weight_reps|no|
|1|reverse_grip_pulldown|Ściąganie drążka podchwytem|pulldown podchwyt|cable|lats|biceps,upper_back|weight_reps|no|
|1|wide_grip_cable_row|Wiosłowanie szerokim chwytem na wyciągu|row szeroko|cable|upper_back|shoulders_rear,lats,biceps|weight_reps|no|
|1|single_arm_cable_row|Wiosłowanie jednorącz na wyciągu|row jednorącz|cable|lats|upper_back,biceps|weight_reps|yes|
|1|cable_rear_delt_fly|Odwrotne rozpiętki na wyciągu|tył barku brama|cable|shoulders_rear|upper_back|weight_reps|no|
|1|cable_y_raise|Unoszenie ramion w Y na wyciągu|Y-raise|cable|traps|shoulders_rear,shoulders_side|weight_reps|no|
|1|behind_back_cable_lateral_raise|Wznosy bokiem na wyciągu zza pleców|boki zza pleców|cable|shoulders_side|traps|weight_reps|yes|
|1|cable_front_raise|Wznosy w przód na wyciągu|przód barku wyciąg|cable|shoulders_front||weight_reps|no|
|1|cable_upright_row|Podciąganie drążka wzdłuż tułowia na wyciągu|upright row wyciąg|cable|shoulders_side|traps,biceps|weight_reps|no|
|1|cable_shrug|Unoszenie barków na wyciągu|szrugsy wyciąg|cable|traps|forearms|weight_reps|no|
|1|bayesian_curl|Uginanie ramienia na wyciągu za tułowiem|bayesian curl|cable|biceps|forearms|weight_reps|yes|
|1|rope_hammer_curl|Uginanie młotkowe z liną|młotki lina|cable|biceps|forearms|weight_reps|no|
|1|cable_preacher_curl|Uginanie na modlitewniku z wyciągiem|modlitewnik wyciąg|cable|biceps|forearms|weight_reps|no|
|2|high_cable_curl|Uginanie ramion na górnych wyciągach|podwójny biceps brama|cable|biceps||weight_reps|no|
|1|single_arm_pushdown|Prostowanie ramienia jednorącz na wyciągu|triceps jednorącz|cable|triceps||weight_reps|yes|
|1|cross_cable_triceps|Prostowanie ramion na krzyż na wyciągu|cross triceps|cable|triceps||weight_reps|no|
|1|single_arm_overhead_cable_extension|Prostowanie ramienia nad głową na wyciągu|overhead jednorącz|cable|triceps||weight_reps|yes|
|2|reverse_grip_pushdown|Prostowanie ramion podchwytem na wyciągu|triceps podchwyt|cable|triceps||weight_reps|no|
|1|cable_external_rotation|Rotacja zewnętrzna na wyciągu|rotatory zewnętrzne|cable|rotator_cuff*|shoulders_rear|weight_reps|yes|
|1|cable_internal_rotation|Rotacja wewnętrzna na wyciągu|rotatory wewnętrzne|cable|rotator_cuff*||weight_reps|yes|
|1|cable_lift|Unoszenie uchwytu po skosie na wyciągu|drwal od dołu|cable|obliques|abs|weight_reps|yes|
|1|cable_side_bend|Skłony boczne na wyciągu|skłony boczne wyciąg|cable|obliques||weight_reps|yes|

## F Upper body, free weight (28)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|decline_bench_press|Wyciskanie sztangi na skosie ujemnym|ujemny skos|barbell|chest|triceps,shoulders_front|weight_reps|no|
|1|incline_dumbbell_fly|Rozpiętki hantlami na skosie|rozpiętki skos|dumbbell|chest|shoulders_front|weight_reps|no|
|1|neutral_grip_dumbbell_press|Wyciskanie hantli chwytem neutralnym|hantle neutral|dumbbell|chest|triceps,shoulders_front|weight_reps|no|
|1|single_arm_dumbbell_press|Wyciskanie hantla jednorącz leżąc|jednorącz leżąc|dumbbell|chest|triceps,shoulders_front,obliques|weight_reps|yes|
|2|pause_bench_press|Wyciskanie leżąc z pauzą|ława z pauzą|barbell|chest|triceps,shoulders_front|weight_reps|no|
|1|standing_dumbbell_press|Wyciskanie hantli stojąc|OHP hantle|dumbbell|shoulders_front|triceps,shoulders_side|weight_reps|no|
|1|single_arm_dumbbell_shoulder_press|Wyciskanie hantla nad głowę jednorącz|OHP jednorącz|dumbbell|shoulders_front|triceps,shoulders_side,obliques|weight_reps|yes|
|1|seated_barbell_press|Wyciskanie sztangi siedząc|żołnierskie siedząc|barbell|shoulders_front|triceps,shoulders_side|weight_reps|no|
|2|push_press|Wyciskanie z wybiciem nóg|push press|barbell|shoulders_front|triceps,quads|weight_reps|no|
|1|lean_away_lateral_raise|Wznosy bokiem w odchyleniu|lean-away|dumbbell|shoulders_side|traps|weight_reps|yes|
|1|incline_rear_delt_raise|Odwrotne rozpiętki na ławce skośnej|tył barku na ławce|dumbbell|shoulders_rear|upper_back|weight_reps|no|
|2|plate_front_raise|Wznosy talerza w przód|przód talerzem|other|shoulders_front||weight_reps|no|
|1|incline_dumbbell_row|Wiosłowanie hantlami na ławce skośnej|hantle z podparciem|dumbbell|upper_back|lats,biceps,shoulders_rear|weight_reps|no|
|1|pendlay_row|Wiosłowanie Pendlaya|pendlay|barbell|upper_back|lats,biceps,lower_back|weight_reps|no|
|1|reverse_grip_barbell_row|Wiosłowanie sztangą podchwytem|row podchwyt|barbell|lats|upper_back,biceps|weight_reps|no|
|2|seal_row|Wiosłowanie sztangą leżąc na ławce|seal row|barbell|upper_back|lats,biceps|weight_reps|no|
|2|meadows_row|Wiosłowanie Meadowsa|meadows row|barbell|lats|upper_back,biceps|weight_reps|yes|
|1|spider_curl|Uginanie na ławce skośnej przodem|spider curl|dumbbell|biceps|forearms|weight_reps|no|
|1|dumbbell_preacher_curl|Uginanie na modlitewniku z hantlem|modlitewnik hantel|dumbbell|biceps|forearms|weight_reps|yes|
|1|cross_body_hammer_curl|Uginanie młotkowe po skosie|młotki na krzyż|dumbbell|biceps|forearms|weight_reps|yes|
|2|zottman_curl|Uginanie Zottmana|zottman|dumbbell|biceps|forearms|weight_reps|no|
|1|dumbbell_skull_crusher|Prostowanie ramion z hantlami leżąc|francuz hantle|dumbbell|triceps||weight_reps|no|
|1|ez_overhead_extension|Wyciskanie francuskie siedząc|francuz siedząc|ez_bar|triceps||weight_reps|no|
|2|jm_press|Wyciskanie JM|JM press|barbell|triceps|chest|weight_reps|no|
|1|reverse_wrist_curl|Prostowanie nadgarstków|wrist extension|dumbbell|forearms||weight_reps|no|
|1|dead_hang|Zwis na drążku|dead hang|bodyweight|forearms|lats|time|no|
|1|suitcase_carry|Spacer z ciężarem w jednej ręce|suitcase carry|dumbbell|obliques|forearms,traps|time|yes|
|2|overhead_carry|Spacer z ciężarem nad głową|overhead carry|dumbbell|shoulders_front|traps,abs|time|yes|

## G Home, bands, kettlebell, suspension (32)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|band_squat|Przysiad z gumą|siad guma|band|quads|glutes|reps_only|no|
|1|band_rdl|Martwy ciąg rumuński z gumą|RDL guma|band|hamstrings|glutes|reps_only|no|
|1|band_hip_thrust|Hip thrust z gumą oporową|hip thrust guma|band|glutes|hamstrings|reps_only|no|
|1|band_glute_kickback|Odwodzenie nogi w tył z gumą|kickback guma|band|glutes|hamstrings|reps_only|yes|
|1|band_standing_hip_abduction|Odwodzenie nogi bokiem z gumą|odwodzenie guma|band|abductors|glutes|reps_only|yes|
|1|band_seated_hip_abduction|Rozwodzenie kolan siedząc z gumą|rozwodzenie guma|band|abductors|glutes|reps_only|no|
|1|band_hip_adduction|Przywodzenie nogi z gumą|przywodzenie guma|band|adductors||reps_only|yes|
|1|band_monster_walk|Chodzenie po skosie z gumą|monster walk|band|abductors|glutes|reps_only|no|
|1|fire_hydrant|Odwodzenie nogi w klęku podpartym bokiem|fire hydrant|bodyweight|abductors|glutes|reps_only|yes|
|1|band_leg_curl|Uginanie nogi z gumą|leg curl guma|band|hamstrings|calves|reps_only|yes|
|1|band_leg_extension|Prostowanie nogi z gumą|leg extension guma|band|quads||reps_only|yes|
|1|band_chest_press|Wyciskanie z gumą|press guma|band|chest|triceps,shoulders_front|reps_only|no|
|1|band_fly|Rozpiętki z gumą|rozpiętki guma|band|chest|shoulders_front|reps_only|no|
|1|band_shoulder_press|Wyciskanie nad głowę z gumą|OHP guma|band|shoulders_front|triceps,shoulders_side|reps_only|no|
|1|band_lateral_raise|Wznosy bokiem z gumą|boki guma|band|shoulders_side||reps_only|no|
|1|band_face_pull|Przyciąganie gumy do twarzy|face pull guma|band|shoulders_rear|upper_back,traps|reps_only|no|
|1|band_curl|Uginanie ramion z gumą|biceps guma|band|biceps|forearms|reps_only|no|
|1|band_pushdown|Prostowanie ramion z gumą|triceps guma|band|triceps||reps_only|no|
|1|band_assisted_pull_up|Podciąganie z pomocą gumy|podciąganie z gumą|band|lats|biceps,upper_back|bodyweight|no|
|1|band_external_rotation|Rotacja zewnętrzna z gumą|rotatory guma|band|rotator_cuff*|shoulders_rear|reps_only|yes|
|1|band_pallof_press|Wypychanie Pallofa z gumą|pallof guma|band|obliques|abs|reps_only|yes|
|1|band_push_up|Pompki z gumą|pompki guma|band|chest|triceps,shoulders_front|reps_only|no|
|1|kettlebell_row|Wiosłowanie kettlem jednorącz|row KB|kettlebell|upper_back|lats,biceps|weight_reps|yes|
|1|kettlebell_press|Wyciskanie kettla nad głowę|press KB|kettlebell|shoulders_front|triceps,shoulders_side|weight_reps|yes|
|2|kettlebell_clean|Zarzut kettla|clean KB|kettlebell|glutes|hamstrings,forearms|weight_reps|yes|
|2|turkish_get_up|Wstawanie tureckie|TGU|kettlebell|shoulders_front|abs,obliques,glutes|weight_reps|yes|
|2|kettlebell_single_arm_swing|Swing kettla jednorącz|swing jednorącz|kettlebell|glutes|hamstrings,obliques|weight_reps|yes|
|1|dumbbell_thruster|Przysiad z wyciskaniem hantli|thruster|dumbbell|quads|shoulders_front,glutes,triceps|weight_reps|no|
|2|renegade_row|Wiosłowanie hantlami w podporze|renegade row|dumbbell|upper_back|abs,obliques,lats|weight_reps|no|
|1|suspension_row|Wiosłowanie na taśmach|TRX row|other|upper_back|lats,biceps|reps_only|no|
|1|suspension_push_up|Pompki na taśmach|pompki TRX|other|chest|triceps,abs|reps_only|no|
|2|suspension_leg_curl|Uginanie nóg na taśmach|leg curl TRX|other|hamstrings|glutes|reps_only|no|

## H Core (17)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|hollow_hold|Pozycja kołyski|hollow body|bodyweight|abs||time|no|
|1|plank_shoulder_tap|Deska z dotykaniem barków|shoulder taps|bodyweight|abs|obliques,shoulders_front|reps_only|no|
|1|side_plank_hip_dip|Opuszczanie bioder w desce bocznej|side plank dips|bodyweight|obliques|abductors|reps_only|yes|
|1|bear_hold|Podpór niedźwiedzia|bear hold|bodyweight|abs|quads,shoulders_front|time|no|
|1|decline_crunch|Spięcia na ławce skośnej|brzuch na skosie|bodyweight|abs|obliques|bodyweight|no|
|1|sit_up|Siady z leżenia|brzuszki|bodyweight|abs|obliques|bodyweight|no|
|1|bicycle_crunch|Spięcia z naprzemiennym skrętem|rowerek|bodyweight|obliques|abs|reps_only|no|
|1|heel_touch|Sięganie do pięt leżąc|heel touches|bodyweight|obliques|abs|reps_only|no|
|2|v_up|Scyzoryki|V-up|bodyweight|abs|obliques|reps_only|no|
|2|toes_to_bar|Unoszenie stóp do drążka|T2B|bodyweight|abs|lats|reps_only|no|
|2|dragon_flag|Opuszczanie wyprostowanego ciała|dragon flag|bodyweight|abs|obliques,lats|reps_only|no|
|1|swiss_ball_crunch|Spięcia na piłce|brzuch piłka|other|abs|obliques|reps_only|no|
|1|swiss_ball_rollout|Wytaczanie piłki|rollout piłka|other|abs|lats|reps_only|no|
|1|dumbbell_side_bend|Skłony boczne z hantlem|skłony boczne|dumbbell|obliques||weight_reps|yes|
|2|hanging_oblique_raise|Unoszenie kolan w zwisie po skosie|skośne w zwisie|bodyweight|obliques|abs|reps_only|no|
|2|landmine_rotation|Rotacje z półsztangą|landmine 180|barbell|obliques|abs,shoulders_front|weight_reps|no|
|1|mcgill_curl_up|Spięcie z neutralnymi lędźwiami|curl-up|bodyweight|abs||reps_only|no|

## I Calisthenics and power (20)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|neutral_grip_pull_up|Podciąganie chwytem neutralnym|podciąganie młotkowe|bodyweight|lats|biceps,upper_back|bodyweight|no|
|1|negative_pull_up|Podciąganie negatywne|negatywy|bodyweight|lats|biceps,upper_back|reps_only|no|
|1|scapular_pull_up|Podciąganie łopatkowe|scap pull|bodyweight|traps|lats|reps_only|no|
|1|scapular_push_up|Pompki łopatkowe|scap push-up|bodyweight|serratus*|shoulders_front|reps_only|no|
|1|wide_push_up|Pompki szerokie|pompki szeroko|bodyweight|chest|triceps,shoulders_front|reps_only|no|
|1|deficit_push_up|Pompki na uchwytach|deficit push-up|bodyweight|chest|triceps,shoulders_front|bodyweight|no|
|2|archer_push_up|Pompki łucznika|archer|bodyweight|chest|triceps|reps_only|yes|
|2|wall_handstand_push_up|Pompki w staniu na rękach przy ścianie|HSPU|bodyweight|shoulders_front|triceps,traps|reps_only|no|
|2|ring_dip|Pompki na kółkach|ring dip|other|chest|triceps,shoulders_front|bodyweight|no|
|2|pistol_squat|Przysiad na jednej nodze|pistolet|bodyweight|quads|glutes,adductors|bodyweight|yes|
|3|muscle_up|Wejście siłowe|muscle-up|bodyweight|lats|chest,triceps|bodyweight|no|
|3|l_sit|Podpór z nogami w przód|L-sit|bodyweight|abs|triceps|time|no|
|1|box_jump|Wskok na skrzynię|box jump|bodyweight|quads|glutes,calves|reps_only|no|
|2|power_clean|Zarzut siłowy|power clean|barbell|glutes|quads,hamstrings,traps|weight_reps|no|
|3|clean_and_jerk|Podrzut|C&J|barbell|quads|glutes,shoulders_front,traps|weight_reps|no|
|3|power_snatch|Rwanie siłowe|power snatch|barbell|glutes|hamstrings,traps,shoulders_front|weight_reps|no|
|1|wall_ball|Rzut piłką o ścianę z przysiadu|wall ball|other|quads|shoulders_front,glutes|weight_reps|no|
|2|medicine_ball_slam|Rzut piłką o podłogę|ball slam|other|abs|lats|weight_reps|no|
|1|sled_push|Pchanie sań|sanki|other|quads|glutes,calves|time|no|
|2|battle_ropes|Fale linami|liny|other|shoulders_front|abs,forearms|time|no|

## J Warm-up and mobility (17)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|cat_cow|Koci grzbiet|cat-cow|bodyweight|mobility*||reps_only|no|
|1|worlds_greatest_stretch|Wykrok z rotacją tułowia|WGS|bodyweight|mobility*||reps_only|yes|
|1|hip_90_90|Przejścia bioder 90/90|90/90|bodyweight|mobility*||reps_only|no|
|1|deep_squat_hold|Utrzymanie głębokiego przysiadu|deep squat|bodyweight|mobility*||time|no|
|1|hip_flexor_stretch|Rozciąganie zginaczy biodra w klęku|zginacze biodra|bodyweight|mobility*||time|yes|
|1|ankle_rock|Wysuwanie kolana nad stopę|mobilizacja kostki|bodyweight|mobility*||reps_only|yes|
|1|thoracic_rotation|Rotacje odcinka piersiowego|open book|bodyweight|mobility*||reps_only|yes|
|1|wall_slide|Ślizgi ramion po ścianie|wall slide|bodyweight|mobility*||reps_only|no|
|1|band_pass_through|Przenoszenie gumy nad głową|wykręty|band|mobility*||reps_only|no|
|1|leg_swing_front|Wymachy nogą w przód i tył|wymachy przód|bodyweight|mobility*||reps_only|yes|
|1|leg_swing_side|Wymachy nogą w bok|wymachy bok|bodyweight|mobility*||reps_only|yes|
|1|arm_circle|Krążenia ramion|krążenia|bodyweight|mobility*||reps_only|no|
|1|hamstring_stretch|Rozciąganie tyłu uda|rozciąganie dwugłowych|bodyweight|mobility*||time|yes|
|1|calf_stretch|Rozciąganie łydki przy ścianie|rozciąganie łydki|bodyweight|mobility*||time|yes|
|1|figure_four_stretch|Rozciąganie pośladka leżąc|figura 4|bodyweight|mobility*||time|yes|
|1|child_pose|Pozycja dziecka|child pose|bodyweight|mobility*||time|no|
|1|inchworm|Przejście dłońmi do podporu|inchworm|bodyweight|mobility*||reps_only|no|

## K Cardio (12)

|P|key|Polish name|gym name|equipment|primary|secondary|set type|unilateral|
|-|-|-|-|-|-|-|-|-|
|1|incline_walk|Marsz pod górę na bieżni|bieżnia pod górę|cardio_machine|cardio*||cardio|no|
|1|treadmill_run|Bieg na bieżni|bieg bieżnia|cardio_machine|cardio*||cardio|no|
|1|outdoor_run|Bieg w terenie|bieganie|other|cardio*||cardio|no|
|1|outdoor_walk|Marsz w terenie|spacer|other|cardio*||cardio|no|
|1|spin_bike|Rower spinningowy|spinning|cardio_machine|cardio*||cardio|no|
|1|recumbent_bike|Rower poziomy|rower z oparciem|cardio_machine|cardio*||cardio|no|
|1|air_bike|Rower powietrzny|assault bike|cardio_machine|cardio*||cardio|no|
|1|ski_erg|Ergometr narciarski|ski erg|cardio_machine|cardio*||cardio|no|
|1|outdoor_cycling|Jazda na rowerze|rower|other|cardio*||cardio|no|
|1|swimming|Pływanie|basen|other|cardio*||cardio|no|
|2|arm_ergometer|Ergometr ręczny|UBE|cardio_machine|cardio*||cardio|no|
|2|jumping_jack|Pajacyki|pajace|bodyweight|cardio*||time|no|
