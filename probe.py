import numpy as np, wave
with wave.open('track.wav') as f:
    sr=f.getframerate()
    x=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(float)/32768
print("RMS", np.mean(x*x)**.5, len(x)/sr)
# FFT windows with a 5 ms hop
spec=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,1024)[::80]*np.hanning(1024),axis=1))
for f1,f2 in [(1,10),(10,480),(1,480)]:
    z=spec[:,f1:f2]
    strength=np.maximum(0,np.diff(np.log(1+z*2),n=1,axis=0)).sum(axis=1)
    strength=np.convolve(strength,[.3,.7,1,.7,.3],mode='same')
    strength=np.maximum(0,strength-np.percentile(strength,60))
    corr=np.fft.irfft(abs(np.fft.rfft(strength,n=40000))**2)
    tops=[i for i in range(63,600) if corr[i]>=max(corr[i-5:i+6])]
    print("Band",f1,f2,"periods",[(i,round(12000/i,2),round(corr[i]/corr[0],3)) for i in sorted(tops,key=lambda i:-corr[i])[:9]])
    peaks=[i for i in range(15,len(strength)-15) if strength[i]>=max(strength[i-15:i+16]) and strength[i]>0]
    for sec in range(0,94,8):
        in_range=[i for i in peaks if sec*200<=i<(sec+8)*200]
        out=sorted(sorted(in_range,key=lambda i:-strength[i])[:15])
        print(sec," ".join(str(round(i*.005+.032,3)) for i in out))
    freqs=np.arange(80,165,.025)
    times=np.arange(len(strength))*.005+.032
    scores=np.array([np.sum(strength*np.exp(2j*np.pi*times*hz/60)) for hz in freqs])
    top=np.argmax(abs(scores))
    bpm=freqs[top]
    print("BEST",bpm,np.angle(scores[top])/(2*np.pi)*60/bpm)
    for i in range(0,len(strength),2000):
        v=np.sum(strength[i:i+2000]*np.exp(2j*np.pi*times[i:i+2000]*bpm/60))
        print("offset",i//200,round(np.angle(v)/(2*np.pi)*60/bpm,4),round(abs(v)/strength[i:i+2000].sum(),3))
