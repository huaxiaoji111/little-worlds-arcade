#!/usr/bin/env python3
"""Run the complete 16.0 regression suite and build verified local release artifacts."""
from pathlib import Path
import argparse, hashlib, json, re, subprocess, sys, tempfile, base64, os
from android_games_build.release_version import OFFICIAL_PACKAGE, PREVIEW_PACKAGE, PREVIEW_TAG, version_for
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'build-output'
NAME='微光游乐场16.0-晶潮遗城'
TOOLS=ROOT/'android_games_build'
def run(*args,capture=False):
    print('+',' '.join(map(str,args)),flush=True)
    return subprocess.run(list(map(str,args)),cwd=ROOT,check=True,text=True,
                          capture_output=capture,timeout=360).stdout
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target',choices=['web','apk','all'],default='all')
    parser.add_argument('--keydir',type=Path,default=ROOT/'.local-signing')
    parser.add_argument('--official',action='store_true',help='Require the authorized original release certificate and existing private key.')
    args=parser.parse_args()
    if args.official:
        key=args.keydir/'arcade-signing-key.pem'; cert=args.keydir/'arcade-certificate.der'
        if args.target=='web' or not key.is_file() or not cert.is_file() or sha(cert)!=sha(TOOLS/'release-public-certificate.der'):
            parser.error('--official requires the existing original release signing identity, not a generated key')
    run(sys.executable,'qa/release-version-audit.py')
    run(sys.executable,'qa/release-assets.py','self-test')
    for f in sorted((ROOT/'dist').rglob('*.js')):run('node','--check',f.relative_to(ROOT))
    run('node','preflight.cjs')
    tests=sorted(ROOT.glob('test-*.cjs'))+[ROOT/'qa/audit-actions.cjs',ROOT/'tests/crystal-balance.js']
    report=OUT/'voyage-stress-v16.json';moon=OUT/'moon-stress-v16.json';tide=OUT/'tide-stress-v16.json';quality=OUT/'quality-audit-v16.json';skill=OUT/'quality-skill-v16.json';frontier=OUT/'quality-frontier-v16.json';frontier_skill=OUT/'quality-frontier-skill-v16.json';OUT.mkdir(exist_ok=True);os.environ['VOYAGE_REPORT']=str(report);os.environ['MOON_REPORT']=str(moon);os.environ['TIDE_REPORT']=str(tide);os.environ['QUALITY_REPORT']=str(quality);os.environ['SKILL_REPORT']=str(skill);os.environ['FRONTIER_QUALITY_REPORT']=str(frontier);os.environ['FRONTIER_SKILL_REPORT']=str(frontier_skill);wave4=OUT/'quality-wave4-v16.json';wave4strategy=OUT/'quality-strategy-wave4-v16.json';os.environ['WAVE4_REPORT']=str(wave4);os.environ['WAVE4_STRATEGY_REPORT']=str(wave4strategy)
    for f in tests:
        extra=['all','--multi'] if f.name=='audit-actions.cjs' else ['20','200'] if f.name=='crystal-balance.js' else ['--assert'] if f.name=='test-nova-arcade.cjs' else ['--stress'] if f.name in ('test-horizon.cjs','test-dream.cjs','test-promenade.cjs','test-master.cjs','test-advanced.cjs','test-forge.cjs','test-voyage.cjs','test-moon.cjs','test-tide.cjs') else []
        run('node',f.relative_to(ROOT),*extra)
    run('node','qa/quality-skill.cjs','10')
    run('node','qa/frontier-skill.cjs','10')
    run('node','qa/detective-witness-audit.cjs','40')
    run('node','qa/mosaic-hybrid-audit.cjs','24')
    run('node','qa/rail-duty-audit.cjs','30')
    run('node','qa/logistics-audit.cjs','24','50')
    run('node','qa/quick-play-audit.cjs')
    run('node','qa/flow-replay-audit.cjs')
    run('node','qa/momentum-routes.cjs')
    run('node','qa/patron-policy.cjs','80')
    run('node','qa/balance-control.cjs')
    run('node','qa/synergy-policy.cjs','18')
    run('node','qa/logic-depth-audit.cjs','30')
    run('node','qa/skill-mastery.cjs')
    run('node','qa/skill-control.cjs')
    run('node','qa/swing-mastery.cjs')
    run('node','qa/swing-control.cjs')
    run('node','qa/lander-mastery.cjs')
    run('node','qa/lander-control.cjs')
    run('node','qa/rain-choices.cjs')
    run('node','qa/rain-control.cjs')
    run('node','qa/beacon-stamps.cjs')
    run('node','qa/beacon-control.cjs')
    run('node','qa/rescue-hold.cjs')
    run('node','qa/nonogram-draft.cjs')
    run('node','qa/dive-forecast.cjs')
    run('node','qa/race-forecast.cjs')
    run('node','qa/race-recommendation.cjs')
    run('node','qa/race-recommendation-band.cjs')
    run('node','qa/race-recommendation-margin.cjs')
    run('node','qa/race-recommendation-tiebreak.cjs')
    run('node','qa/race-recommendation-action.cjs')
    run('node','qa/race-recommendation-receipt.cjs')
    run('node','qa/race-recommendation-outcome.cjs')
    run('node','qa/clock-risk-step.cjs')
    run('node','qa/clock-safe-prefix.cjs')
    run('node','qa/clock-trim-safe-prefix.cjs')
    run('node','qa/clock-forecast.cjs')
    run('node','qa/clock-trace.cjs')
    run('node','qa/preview22-replay-boundary.cjs')
    run(sys.executable,'build.py',args.target,'--keydir',args.keydir.resolve(),*([] if args.official else ['--preview']))
    result={'version':'16.0','tests_passed':len(tests),'artifacts':[],'official':args.official}
    if args.target in ('web','all'):
        web=OUT/(NAME+'网页版.html'); text=web.read_text(encoding='utf8')
        assert not re.search(r'<script\s+src=|<link\s+rel=["\']stylesheet',text,re.I)
        assert 'window.ARCADE_LEGACY_HTML' in text and 'window.ARCADE_IMAGES' in text
        for f in (ROOT/'dist').rglob('*.webp'):assert base64.b64encode(f.read_bytes()).decode() in text, f.name
        with tempfile.TemporaryDirectory() as tmp:
            for i,src in enumerate(re.findall(r'<script>(.*?)</script>',text,re.I|re.S)):
                p=Path(tmp)/f'{i}.js'; p.write_text(src,encoding='utf8');run('node','--check',p)
        result['artifacts'].append({'file':web.name,'bytes':web.stat().st_size,'sha256':sha(web)})
    if args.target in ('apk','all'):
        apk=OUT/(NAME+'-自签名.apk'); info=json.loads(run(sys.executable,TOOLS/'verify_apk.py',apk,capture=True))
        sig=json.loads(run(sys.executable,TOOLS/'apk_sign.py','verify',apk,capture=True))
        expected_package=OFFICIAL_PACKAGE if args.official else PREVIEW_PACKAGE
        assert sig['ok'] and (info['version_code'],info['version_name'],info['package'])==(*version_for(expected_package),expected_package)
        assert info['sha256']==sig['apk_sha256']==sha(apk)
        if args.official:
            assert sig['certificate_sha256']==[sha(TOOLS/'release-public-certificate.der')]
            dest=OUT/(NAME+'-原证书.apk');apk.replace(dest);apk=dest
        result['artifacts'].append({'file':apk.name,'bytes':apk.stat().st_size,'sha256':sha(apk),'certificate_sha256':sig['certificate_sha256'],'package':info['package'],'version_code':info['version_code'],'version_name':info['version_name']})
    if report.is_file():result['voyage_stress']=json.loads(report.read_text())
    if moon.is_file():result['moon_stress']=json.loads(moon.read_text())
    if tide.is_file():result['tide_stress']=json.loads(tide.read_text())
    if quality.is_file():
        audit=json.loads(quality.read_text());result['quality_audit']={k:audit[k] for k in ('scope','deepRework','masteryContracts','reviewQueue','practiceReplay','inspected','configs','humanPlaytest')}
    if skill.is_file():
        x=json.loads(skill.read_text());result['skill_cohort_diagnostics']={'tests':x['tests'],'seeds_per_cell':x['seedsPerCell'],'games':list(x['games']),'note':x['note']}
    if frontier.is_file():result['old_worlds_rework']=json.loads(frontier.read_text())
    if frontier_skill.is_file():result['old_worlds_policy_diagnostics']=json.loads(frontier_skill.read_text())
    if wave4.is_file():result['wave4_puzzle_diagnostics']=json.loads(wave4.read_text())
    if wave4strategy.is_file():result['wave4_strategy_diagnostics']=json.loads(wave4strategy.read_text())
    result['quality_full']=json.loads((OUT/'quality-full-v16.json').read_text());result['additional_mastery_route_witnesses']='12 chapter routes: alternate card blocking and sail treasure strategies';result['release_preview']=PREVIEW_TAG.removeprefix('v');result['new_runtime_art_assets_this_wave']=0;result['browser_testing']='CI separately validates actual Chromium interaction';result['physical_android_testing']='not performed'
    depth={}
    for name,fields in [('detective-witness-audit',('runs','cases','witnessGroups','moreThanTenCandidates')),('mosaic-hybrid-audit',('total','essentialProofs','uniquePatterns')),('rail-duty-audit',('runs','trains','mandatoryStops'))]:
        a=json.loads((OUT/(name+'.json')).read_text());depth[name]={k:a[k] for k in fields}
    result['quality_depth']={'additional_core_reworks':['detective','mosaic','rail'],'cumulative_core_reworks':62,'retained_mastery_worlds':25,'campaign_chapter_scope':504,'art_assets':4,'diagnostics':depth,'scope':'Three additional original core-rule reworks, with independent solver and legal input witnesses. No physical Android or human playtesting.'}
    q=json.loads((OUT/'logistics-audit.json').read_text());result['quality_logistics']={'additional_core_reworks':['factory','tea','ruins'],'cumulative_core_reworks':65,'retained_mastery_worlds':25,'campaign_chapter_scope':504,'art_assets':4,'diagnostics':{k:{f:v for f,v in a.items() if f!='rows'} for k,a in q.items()},'scope':'Actual rule and input witnesses; no human or physical Android playtesting.'}
    result['quality_flow']={'core_reworks_this_wave':['tactics','gardenlife','cards'],'cumulative_core_reworks':68,'difficulty_options':['casual','normal','expert'],'automatic_routes':75,'quick_play_audit':json.loads((OUT/'quick-play-audit.json').read_text()),'strategy_audit':json.loads((OUT/'flow-strategy-audit.json').read_text()),'replay_audit':json.loads((OUT/'flow-replay-audit.json').read_text()),'new_runtime_art_assets':4,'human_playtest':'not performed'}
    result['quality_momentum']={'core_reworks_this_wave':['jump','sail','air','orbit','forge','reef','train','bakery'],'cumulative_core_reworks':76,'difficulty_options':['casual','normal','expert'],'new_runtime_art_assets':8,'policy_audit':json.loads((OUT/'momentum-strategy-audit.json').read_text()),'routes':json.loads((OUT/'momentum-route-audit.json').read_text()),'human_playtest':'not performed'}
    result['quality_finish']={'core_reworks_this_wave':['starcore','alchemy','garden','defense','pinball','camp','crystal','rhythm'],'cumulative_core_reworks':84,'campaign_chapter_scope':504,'difficulty_options':['casual','normal','expert'],'new_runtime_art_assets':8,'mechanic_audit':json.loads((OUT/'finish-mechanics-audit.json').read_text()),'scope':'All 84 catalog games covered by the cumulative mechanics-rework audit; human difficulty and fun are not certified.'}
    result['quality_dive_forecast']={'forecast':json.loads((OUT/'dive-forecast-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Pure one-action and hypothetical current-round end preview; no state mutation, next-floor information, automatic play or changed rules. Human and Android hardware trials not performed.'}
    result['quality_nonogram']={'draft':json.loads((OUT/'nonogram-draft-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Free independent pencil marks, selected public row/column pattern counts, contradiction visibility, straight-swipe interpolation and owner pointer; no hidden solution used; no human or physical Android trials.'}
    result['quality_rescue']={'hold':json.loads((OUT/'rescue-hold-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Optional finite rope hold, pure drift forecast and manual alignment, original manual routes and rope type constraints preserved. Deliberately displaced synthetic diagnostic, no human or physical Android trials.'}
    result['quality_beacon']={'stamps':json.loads((OUT/'beacon-stamps-v16.json').read_text()),'control':json.loads((OUT/'beacon-control-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Optional exact dark-window stamp holds, next-phase light forecast, unchanged primary routes, original pearl/exposure/score ceiling and modes. No human or physical Android trials.'}
    result['quality_rain']={'choices':json.loads((OUT/'rain-choices-v16.json').read_text()),'control':json.loads((OUT/'rain-control-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Optional paired color alternatives on surplus drops, one logical settlement per slot, original seed schedule, quotas, three modes and score ceiling unchanged. No human or physical Android trials.'}
    result['quality_landing']={'mastery_routes':json.loads((OUT/'lander-mastery-v16.json').read_text()),'synthetic_control':json.loads((OUT/'lander-control-v16.json').read_text()),'new_runtime_art_assets':0,'scope':'Optional vertical-only approach control, neutral-brake forecast and signed lateral HUD; actual gate, velocity, fuel and all three difficulties preserved. No physical Android or human testing.'}
    result['quality_swing']={'timing_routes':json.loads((OUT/'swing-mastery-v16.json').read_text()),'synthetic_control':json.loads((OUT/'swing-control-v16.json').read_text()),'new_runtime_art_assets':8,'scope':'Directional precision, bounded early input buffer and late grace; exact route and score accounting; no human or physical Android testing.'}
    result['quality_skill_balance']={'mastery_routes':json.loads((OUT/'skill-mastery-v16.json').read_text()),'control_diagnostics':json.loads((OUT/'skill-control-v16.json').read_text()),'new_runtime_art_assets':8,'scope':'Crane finite stabilization, precise alignment replenishment, slower sweep and fairer socket; photo one-time three-subject quality portfolio. Synthetic controller and public controls, not human or physical-device testing.'}
    result['quality_synergy']={'mechanics':json.loads((OUT/'synergy-policy-v16.json').read_text()),'new_runtime_art_assets':11,'scope':'Five gameplay reworks: paired auction, shared power grid, cold-chain cargo, sequential flood altars and echo rest beats. No human or physical Android tests.'}
    result['quality_balance']={'mechanics':json.loads((OUT/'balance-twelve-audit.json').read_text()),'noisy_controls':json.loads((OUT/'balance-control-v16.json').read_text()),'new_runtime_art_assets':12,'scope':'6 gameplay reworks, 4 new scenes and 8 generated sprites; synthetic control comparison, not human playtest'}
    result['quality_complete']=json.loads((OUT/'mastery-complete-audit.json').read_text());result['quality_complete']['new_runtime_art_assets']=12;result['quality_mastery']=json.loads((OUT/'mastery-expansion-audit.json').read_text());result['quality_mastery']['new_runtime_art_assets']=8;result['quality_replay']={'history':json.loads((OUT/'replay-history-audit.json').read_text()),'patron_policy':json.loads((OUT/'patron-policy-audit.json').read_text()),'new_art_assets':8,'isolated_android_preview':not args.official,'human_playtest':'Not performed'}
    (OUT/'validation-v16.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
