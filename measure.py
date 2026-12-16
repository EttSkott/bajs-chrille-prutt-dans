import soundfile as sf, numpy as np
for i in [1,2]:
    x,sr=sf.read('public/audio/muzz-%d.mp3'%i)
    length=len(x)/sr
    print(i,'len',length,'rate',sr,'rms',np.mean(x**2)**.5,'peak',abs(x).max())
    x=x.mean(axis=1) if x.ndim==2 else x
    lim=np.where(abs(x)>.01)[0]
    print('audible',lim[0]/sr,lim[-1]/sr)
    # Detect kick onsets and measure tempo before quantizing the menu dance.
    frames=np.lib.stride_tricks.sliding_window_view(x,2048)[::240]
    s=np.abs(np.fft.rfft(frames*np.hanning(2048),axis=1))
    steps=np.arange(len(s))*240/sr
    for v in [s[:,:6].sum(axis=1),s[:,:180].sum(axis=1)]:
        flux=np.maximum(0,np.diff(v,prepend=0))
        beats=np.arange(138,151,.025)
        corr=np.array([abs(np.sum(flux*np.exp(2j*np.pi*b/60*steps))) for b in beats])
        b=beats[np.argmax(corr)]
        print('bpm',b,'phase',(np.angle(np.sum(flux*np.exp(2j*np.pi*b/60*steps)))/(2*np.pi)%1)*60/b)
        print('first and last seconds', [(round(t,1),round(np.max(flux[(steps>=t)&(steps<t+.25)]),1)) for t in np.r_[0:1:.25,length-1:length-.06:.25]])
    for sec in [.025,.12,1,3]:
        print('rms at',sec,*[round(np.sqrt(np.mean(chunk**2)),4) for chunk in [x[:int(sr*sec)],x[-int(sr*sec):]]])
