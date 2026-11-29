"""Reproduce the paired synthetic coursework scenarios.

Dataset 2 is the input pool for selecting Dataset 1 records. The two datasets
share customer context. The assumptions describe a possible scenario, not
measured business effects. Run with Python 3 beside Dataset2.json.
"""
from pathlib import Path
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
import json, random, copy, csv, hashlib

ROOT=Path(__file__).resolve().parent
PARAMS=dict(seed=20261125,tracking_completeness=.60,discovery_coverage=.40,
    fewer_orders_before=9,digital_code_orders_removed=1,date_shift_days=-607)
CHANNELS=['Paid Social','Influencer','Farmers Market','Word of Mouth']
def norm(v):return str(v or '').strip().lower()
def digital(r):return norm(r['Campaign_Platform']) in ['instagram','facebook','tiktok']
def tags(r):return digital(r) and norm(r['UTM_Source'])==norm(r['Campaign_Platform']) and norm(r['UTM_Medium']) in ['paid_social','influencer'] and bool(norm(r['UTM_Campaign']))
def response(r):return r['Survey_Discovery_Channel'] in CHANNELS
def bought(r):return r['Converted']==1
def money(v):return float(Decimal(str(v)).quantize(Decimal('.01'),rounding=ROUND_HALF_UP))
def whole(v):return int(Decimal(str(v)).quantize(Decimal('1'),rounding=ROUND_HALF_UP))
def metrics(rows):
    p=[r for r in rows if bought(r)];d=[r for r in rows if digital(r)]
    e=sum(tags(r) or response(r) for r in p);v=sum(response(r) for r in p)
    promo=sum(digital(r) and r['Discount_Code_Used']=='Yes' for r in p)
    return dict(journeys=len(rows),orders=len(p),digital=len(d),tagged=sum(tags(r) for r in d),
        evidence=e,responses=v,promo=promo,allPromo=sum(r['Discount_Code_Used']=='Yes' for r in p),
        revenue=money(sum(Decimal(str(r['Net_Revenue_USD'])) for r in p)),
        gross=money(sum(Decimal(str(r['Gross_Revenue_USD'])) for r in p)),
        discount=money(sum(Decimal(str(r['Discount_USD'])) for r in p)),
        tracking=100*sum(tags(r) for r in d)/len(d) if d else None,
        coverage=100*v/len(p) if p else None,promoRate=100*promo/len(d) if d else None,
        sourceCoverage=100*e/len(p) if p else None,unknownOrders=len(p)-e)

def generate(after):
    rng=random.Random(PARAMS['seed']);rows=copy.deepcopy(after);changes=[];mapping=[]
    def put(i,field,value,rule):
        old=rows[i][field]
        if old!=value:
            changes.append(dict(Baseline_Journey_ID=rows[i]['Journey_ID'],Dataset2_Journey_ID=after[i]['Journey_ID'],Field=field,Dataset2_Value=old,Dataset1_Value=value,Rule=rule))
            rows[i][field]=value
    for i,r in enumerate(rows):
        r['Journey_ID']='BASE-'+str(after[i]['Journey_ID'])
        r['Order_ID']='BASE-'+str(after[i]['Order_ID']) if bought(after[i]) else None
        r['Session_Date']=(date.fromisoformat(after[i]['Session_Date'])-timedelta(days=607)).isoformat()
        mapping.append(dict(Baseline_Journey_ID=r['Journey_ID'],Dataset2_Journey_ID=after[i]['Journey_ID'],Baseline_Date=r['Session_Date'],Dataset2_Date=after[i]['Session_Date']))
    # Select the counterfactual non-purchases once, using the declared seed.
    # One digital code order and eight non-code orders become non-purchases.
    digital_code=sorted(i for i,r in enumerate(after) if bought(r) and digital(r) and r['Discount_Code_Used']=='Yes')
    no_code=sorted(i for i,r in enumerate(after) if bought(r) and r['Discount_Code_Used']!='Yes')
    removed=rng.sample(digital_code,1)+rng.sample(no_code,8)
    incremental=[]
    for i in removed:
        r=after[i]
        incremental.append(dict(Baseline_Journey_ID=rows[i]['Journey_ID'],Dataset2_Journey_ID=r['Journey_ID'],Dataset2_Order_ID=r['Order_ID'],Channel=r['Marketing_Channel'],Gross=r['Gross_Revenue_USD'],Discount=r['Discount_USD'],Net=r['Net_Revenue_USD'],Code_Used=r['Discount_Code_Used']))
        for field,value in dict(Converted=0,Order_ID=None,Units=0,Gross_Revenue_USD=0,Discount_USD=0,Net_Revenue_USD=0,Discount_Code_Used='No',Survey_Discovery_Channel='No response',Attribution_Confidence='Low').items():put(i,field,value,'C Fewer completed purchases before the solution')
    # Clear all UTM fields on a seeded subset. The platform stays in the denominator.
    d=sorted(i for i,r in enumerate(rows) if digital(r))
    missing_tags=rng.sample(d,len(d)-whole(len(d)*PARAMS['tracking_completeness']))
    for i in missing_tags:
        for field in ['UTM_Source','UTM_Medium','UTM_Campaign']:put(i,field,None,'A Incomplete campaign tagging before the solution')
    # Retain a subset of the after-scenario answers. Do not invent different answers.
    p=[i for i,r in enumerate(rows) if bought(r)]
    available=sorted(i for i in p if response(rows[i]))
    keep=set(rng.sample(available,whole(len(p)*PARAMS['discovery_coverage'])))
    for i in available:
        if i not in keep:put(i,'Survey_Discovery_Channel','No response','B Lower discovery response coverage before the solution')
    # Confidence remains only a synthetic category and is not a KPI numerator.
    for i in p:
        if not tags(rows[i]) and not response(rows[i]):put(i,'Attribution_Confidence','Low','D Confidence label follows missing evidence')
    return rows,changes,mapping,incremental

def check(rows):
    assert len(rows)==1500 and len({r['Journey_ID'] for r in rows})==1500
    p=[r for r in rows if bought(r)]
    assert len({r['Order_ID'] for r in p})==len(p)
    for r in rows:
        assert all(r[f]>=0 for f in ['Gross_Revenue_USD','Discount_USD','Net_Revenue_USD'])
        assert money(Decimal(str(r['Gross_Revenue_USD']))-Decimal(str(r['Discount_USD'])))==r['Net_Revenue_USD']
        if not bought(r):assert not r['Order_ID'] and r['Gross_Revenue_USD']==r['Discount_USD']==r['Net_Revenue_USD']==0

if __name__=='__main__':
    after=json.loads((ROOT/'Dataset2.json').read_text())
    before,differences,mapping,extra=generate(after)
    assert generate(after)[0]==before
    for ds in [before,after]:check(ds)
    for name,rows in [('Dataset1',before),('Journey_Map',mapping),('Scenario_Orders',extra)]:
        (ROOT/(name+'.json')).write_text(json.dumps(rows,ensure_ascii=False))
        with (ROOT/(name+'.csv')).open('w',newline='',encoding='utf-8-sig') as f:
            w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    result=dict(parameters=PARAMS,Dataset1=metrics(before),Dataset2=metrics(after),
        bridge=dict(start=metrics(before)['revenue'],additional_gross=money(sum(Decimal(str(r['Gross'])) for r in extra)),additional_discounts=money(sum(Decimal(str(r['Discount'])) for r in extra)),end=metrics(after)['revenue']),checks='passed')
    (ROOT/'scenario_results.json').write_text(json.dumps(result,indent=2))
    print('Dataset 1 and Dataset 2: all checks passed.')
