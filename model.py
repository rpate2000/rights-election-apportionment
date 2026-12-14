"""Deterministic synthetic custody rights-election ledger; no external data."""
import json, sys
from collections import Counter
from pathlib import Path
SEED=27183
ISSUES=30
ACCOUNTS=50_000
M=2**32-1
def hash32(x):
    x=(x^(x>>16))*0x45d9f3b&M
    x=(x^(x>>16))*0x45d9f3b&M
    return x^(x>>16)
def ledger(issue, account):
    x=hash32(issue*ACCOUNTS+account+SEED)
    y=hash32(x)
    units=1+x%180
    first=(8+y%35,units*(5+y%6)//10,y%71)
    amend=(35+y%69,units*(6+x%5)//10,x%97)
    revoke=(55+x%58,0,0)
    return units,x%3,first,amend,revoke
def latest(first,amend,revoke,cutoff,allow_late):
    effective=cutoff+(8 if allow_late else 0)
    return max(((t,i,b,o) for i,(t,b,o) in enumerate((first,amend,revoke)) if t<=effective),default=(-1,-1,0,0))
def allot(rows, capacity, policy):
    """Rows: account, segment, (time,seq,basic,oversubscription)."""
    requested=sum(r[2][3] for r in rows)
    budget=min(capacity,requested)
    if not requested:
        return {}
    if policy=="timestamp":
        out={}
        for acct,_,(t,s,b,o) in sorted(rows,key=lambda r:(r[2][0],r[0])):
            out[acct]=min(o,budget)
            budget-=out[acct]
        return out
    out={a:o*budget//requested for a,_,(_,_,_,o) in rows}
    leftover=budget-sum(out.values())
    order=sorted(rows,key=lambda r:(-(r[2][3]*budget%requested),r[0]))
    for acct,_,_ in order[:leftover]:
        out[acct]+=1
    return out
def build():
    out={"seed":SEED,"issues":{}}
    for i in range(3):
        out["issues"][f"RGT-{i+101}"]=[(a,*ledger(i,a)) for a in range(180)]
    Path(__file__).with_name("sample.json").write_text(json.dumps(out,separators=(",",":"))+"\n")
def audit():
    ct=Counter()
    for i in range(ISSUES):
        for a in range(ACCOUNTS):
            units,group,*changes=ledger(i,a)
            if not all(0<=b<=units and o>=0 for t,b,o in changes):
                raise ValueError((i,a))
            t,s,b,o=latest(*changes,cutoff=90,allow_late=False)
            ct["positions"]+=1
            ct["instructions"]+=len(changes)
            ct[{0:"original",1:"amended",2:"revoked"}[s]]+=1
            ct["active_basic_units"]+=b
            ct["active_excess_units"]+=o
        # Verify funding conservation and account caps on a full 50k-account issue.
        rows=[(a,group,latest(*c,cutoff=90,allow_late=False)) for a in range(ACCOUNTS) for units,group,*c in [ledger(i,a)]]
        for policy in ("proportional","timestamp"):
            capacity=100_001
            grants=allot(rows,capacity,policy)
            assert sum(grants.values())==min(capacity,sum(r[2][3] for r in rows))
            assert all(0<=grants.get(a,0)<=v[3] for a,g,v in rows)
            ct[policy+"_policy_awards"]+=sum(grants.values())
    assert ct["positions"]+ct["instructions"]==6_000_000
    print(json.dumps(ct,sort_keys=True,indent=2))
if __name__=="__main__":
    (audit if "--audit" in sys.argv else build)()
