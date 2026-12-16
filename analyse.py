import numpy as np, soundfile as sf
audio,sr=sf.read('public/audio/muzz-1.mp3')
x=audio.mean(axis=1)
frames=np.lib.stride_tricks.sliding_window_view(x,2048)[::192]
s=np.abs(np.fft.rfft(frames*np.hanning(2048),axis=1))
t=np.arange(len(s))*192/sr+.02133
for f in [s[:,1:7].sum(axis=1),s[:,7:100].sum(axis=1),s[:,100:240].sum(axis=1)]:
  flux=np.maximum(0,np.diff(f,prepend=0))
  print('FIRST',sorted([(round(float(t[i]),3),round(float(flux[i]))) for i in np.argsort(flux[t<5])[-16:]]))
  for beat in range(0,148,8):
    ix=(t>beat*.4)&(t<(beat+8)*.4)
    corr=(flux[ix]*np.exp(2j*np.pi*t[ix]/.4)).sum()
    print('BAR',beat,'phase',round(float(np.angle(corr)/(2*np.pi)*.4),3),'reliability',round(float(abs(corr)/flux[ix].sum()),2),'energy',int(f[ix].mean()),'peaks',np.round(t[np.where(ix)[0][np.argsort(flux[ix])[-5:]]],3))
