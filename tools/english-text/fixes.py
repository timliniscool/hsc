import re
MER={'asa':'as a','anda':'and a','witha':'with a','ofcourse':'of course','itis':'it is','weare':'we are','onthe':'on the','inthe':'in the','ofthe':'of the','tothe':'to the','isa':'is a','ina':'in a','ona':'on a','ofa':'of a','toa':'to a','fora':'for a','Ihave':'I have','Iam':'I am','Iwas':'I was','Thave':'I have','Tam':'I am','wasa':'was a','bya':'by a','thatis':'that is','itwas':'it was','ora':'or a','ihave':'I have'}
def auto(p):
  p=re.sub(r"(?<![\w|])\|(?=[ ’',.])(?!\s*\|)",'I',p);p=re.sub(r"(?<!\w)(?:\||l|T|P|1)(?=['’](?:m|d|ve|ll)\b)",'I',p)
  p=re.sub(r"\bTt(?=['’]?s?\b)",'It',p);p=re.sub(r'\bSection (?:IIl|IIT|ITI|Ill|lll|IIl)\b','Section III',p);p=re.sub(r'\bSection (?:Il|ll|IT|lI)\b','Section II',p);p=re.sub(r'\bhitps?:','https:',p)
  p=re.sub(r"\b[A-Za-z]+\b",lambda m:(MER[m[0]] if m[0] in MER else MER[m[0].lower()].capitalize() if m[0].lower() in MER and m[0][0].isupper() and m[0][1:].islower() and m[0].lower() not in('ora','ina','tam','thave') else m[0]),p)
  p=re.sub(r'\s+([,;.!?])(?=\s|$)',r'\1',p) if not re.search(r'\. \.',p) else p
  return p
