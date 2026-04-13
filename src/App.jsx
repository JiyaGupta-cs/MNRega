import { useEffect, useMemo, useRef, useState } from 'react'
import { ethers } from 'ethers'
import * as blazeface from '@tensorflow-models/blazeface'
import '@tensorflow/tfjs'
import './App.css'

const SEPOLIA_CHAIN_ID = 11155111n

const attendanceAbi = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'string',
        name: 'workerId',
        type: 'string',
      },
      {
        indexed: false,
        internalType: 'string',
        name: 'date',
        type: 'string',
      },
      {
        indexed: false,
        internalType: 'string',
        name: 'recordHash',
        type: 'string',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'timestamp',
        type: 'uint256',
      },
    ],
    name: 'AttendanceStored',
    type: 'event',
  },
  {
    inputs: [
      {
        internalType: 'string',
        name: 'workerId',
        type: 'string',
      },
      {
        internalType: 'string',
        name: 'attendanceDate',
        type: 'string',
      },
      {
        internalType: 'string',
        name: 'recordHash',
        type: 'string',
      },
    ],
    name: 'recordAttendanceHash',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'string',
        name: 'workerId',
        type: 'string',
      },
    ],
    name: 'getAttendanceHash',
    outputs: [
      {
        components: [
          {
            internalType: 'string',
            name: 'workerId',
            type: 'string',
          },
          {
            internalType: 'string',
            name: 'attendanceDate',
            type: 'string',
          },
          {
            internalType: 'string',
            name: 'recordHash',
            type: 'string',
          },
          {
            internalType: 'uint256',
            name: 'timestamp',
            type: 'uint256',
          },
        ],
        internalType: 'struct AttendanceRegistry.Record[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
]

const copy = {
  en: {
    title: 'MNREGA Worker Attendance Portal',
    subtitle: 'Sepolia blockchain registry with live face and location verification',
    english: 'English',
    hindi: 'Hindi',
    wallet: 'Wallet',
    connectWallet: 'Connect MetaMask',
    switchSepolia: 'Switch To Sepolia',
    connectedAs: 'Connected as',
    network: 'Network Chain ID',
    contract: 'Contract Address',
    contractHint: 'Enter deployed Sepolia contract address',
    workerId: 'Worker ID',
    attendanceDate: 'Attendance Date',
    location: 'Location',
    captureLocation: 'Capture Current Location',
    camera: 'Face Recognition',
    startCamera: 'Start Camera',
    verifyFace: 'Verify Face',
    noFace: 'No face detected. Keep your face centered and retry.',
    faceOk: 'Face verified and snapshot hash generated.',
    markAttendance: 'Mark Attendance On Blockchain',
    loading: 'Processing...',
    history: 'Attendance History',
    fetchHistory: 'Fetch Worker History',
    status: 'Status',
    txHash: 'Transaction Hash',
    lng: 'Lng',
    lat: 'Lat',
    accuracy: 'Accuracy',
    date: 'Date',
    timestamp: 'Timestamp',
    recordHash: 'Record Hash',
    missingWallet: 'MetaMask wallet not found.',
    wrongNetwork: 'Please switch to Sepolia before recording attendance.',
    missingInputs: 'Please complete worker ID, contract address, location and face verification.',
    faceDuplicate: 'This face is already registered to a different worker ID. Please verify you are using the correct worker ID.',
  },
  hi: {
    title: 'मनरेगा मजदूर उपस्थिति पोर्टल',
    subtitle: 'Sepolia ब्लॉकचेन रजिस्ट्रेशन, लाइव चेहरा और लोकेशन सत्यापन के साथ',
    english: 'English',
    hindi: 'हिंदी',
    wallet: 'वॉलेट',
    connectWallet: 'MetaMask कनेक्ट करें',
    switchSepolia: 'Sepolia पर स्विच करें',
    connectedAs: 'कनेक्टेड अकाउंट',
    network: 'नेटवर्क चेन आईडी',
    contract: 'कॉन्ट्रैक्ट पता',
    contractHint: 'डिप्लॉय किया हुआ Sepolia कॉन्ट्रैक्ट पता दर्ज करें',
    workerId: 'मजदूर आईडी',
    attendanceDate: 'उपस्थिति तिथि',
    location: 'लोकेशन',
    captureLocation: 'वर्तमान लोकेशन लें',
    camera: 'फेस रिकग्निशन',
    startCamera: 'कैमरा चालू करें',
    verifyFace: 'चेहरा सत्यापित करें',
    noFace: 'चेहरा नहीं मिला। कैमरा के सामने सीधा देखें और फिर कोशिश करें।',
    faceOk: 'चेहरा सत्यापित हुआ और स्नैपशॉट हैश बन गया।',
    markAttendance: 'ब्लॉकचेन पर उपस्थिति दर्ज करें',
    loading: 'प्रोसेस जारी है...',
    history: 'उपस्थिति इतिहास',
    fetchHistory: 'मजदूर इतिहास देखें',
    status: 'स्थिति',
    txHash: 'ट्रांजैक्शन हैश',
    lng: 'देशांतर',
    lat: 'अक्षांश',
    accuracy: 'सटीकता',
    date: 'तिथि',
    timestamp: 'समय',
    recordHash: 'रिकॉर्ड हैश',
    missingWallet: 'MetaMask वॉलेट नहीं मिला।',
    wrongNetwork: 'उपस्थिति दर्ज करने से पहले Sepolia पर स्विच करें।',
    missingInputs: 'मजदूर आईडी, कॉन्ट्रैक्ट पता, लोकेशन और फेस वेरिफिकेशन पूरा करें।',
    faceDuplicate: 'यह चेहरा पहले से किसी अलग मजदूर आईडी के लिए पंजीकृत है। कृपया सत्यापित करें कि आप सही मजदूर आईडी का उपयोग कर रहे हैं।',
  },
}

const todayDate = new Date().toISOString().slice(0, 10)

async function sha256Text(value) {
  const input = new TextEncoder().encode(value)
  const hash = await crypto.subtle.digest('SHA-256', input)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function App() {
  const [language, setLanguage] = useState('en')
  const [contractAddress, setContractAddress] = useState('0x9D7f74d0C41E726EC95884E0e97Fa6129e3b5E99')
  const [workerId, setWorkerId] = useState('')
  const [attendanceDate, setAttendanceDate] = useState(todayDate)
  const [provider, setProvider] = useState(null)
  const [walletAddress, setWalletAddress] = useState('')
  const [chainId, setChainId] = useState(null)
  const [status, setStatus] = useState('')
  const [txHash, setTxHash] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isFaceVerified, setIsFaceVerified] = useState(false)
  const [faceMessage, setFaceMessage] = useState('')
  const [faceSnapshotHash, setFaceSnapshotHash] = useState('')
  const [facePreview, setFacePreview] = useState('')
  const [records, setRecords] = useState([])
  const [geo, setGeo] = useState(null)

  const modelRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const t = copy[language]
  const isSepolia = chainId === SEPOLIA_CHAIN_ID

  const canMarkAttendance = useMemo(
    () =>
      Boolean(
        walletAddress &&
          isSepolia &&
          workerId.trim() &&
          attendanceDate &&
          contractAddress.trim() &&
          geo &&
          isFaceVerified,
      ),
    [walletAddress, isSepolia, workerId, attendanceDate, contractAddress, geo, isFaceVerified],
  )

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  function getFaceRegistry() {
    try {
      return JSON.parse(localStorage.getItem('faceRegistry') || '{}')
    } catch {
      return {}
    }
  }

  function saveFaceToRegistry(faceHash, workerId) {
    const registry = getFaceRegistry()
    registry[faceHash] = workerId
    localStorage.setItem('faceRegistry', JSON.stringify(registry))
  }

  function checkFaceDuplicate(faceHash, currentWorkerId) {
    const registry = getFaceRegistry()
    const registeredWorkerId = registry[faceHash]
    if (registeredWorkerId && registeredWorkerId !== currentWorkerId.trim()) {
      return registeredWorkerId
    }
    return null
  }

  function getContract(activeProvider) {
    if (!ethers.isAddress(contractAddress.trim())) {
      throw new Error(t.contractHint)
    }
    return new ethers.Contract(contractAddress.trim(), attendanceAbi, activeProvider)
  }

  async function connectWallet() {
    try {
      if (!window.ethereum) {
        setStatus(t.missingWallet)
        return
      }
      const nextProvider = new ethers.BrowserProvider(window.ethereum)
      await nextProvider.send('eth_requestAccounts', [])
      const signer = await nextProvider.getSigner()
      const network = await nextProvider.getNetwork()
      setProvider(nextProvider)
      setWalletAddress(await signer.getAddress())
      setChainId(network.chainId)
      setStatus('Wallet connected.')
    } catch (error) {
      setStatus(error.message)
    }
  }

  async function switchToSepolia() {
    try {
      if (!window.ethereum) {
        setStatus(t.missingWallet)
        return
      }
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }],
      })
      if (provider) {
        const network = await provider.getNetwork()
        setChainId(network.chainId)
      }
      setStatus('Switched to Sepolia.')
    } catch (error) {
      setStatus(error.message)
    }
  }

  async function captureLocation() {
    setStatus('')
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeo({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        })
        setStatus('Location captured.')
      },
      (error) => {
        setStatus(error.message)
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    )
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false,
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      streamRef.current = stream
      setStatus('Camera ready.')
    } catch (error) {
      setStatus(error.message)
    }
  }

  async function ensureFaceModel() {
    if (!modelRef.current) {
      modelRef.current = await blazeface.load()
    }
  }

  async function verifyFace() {
    try {
      setFaceMessage('')
      if (!videoRef.current || videoRef.current.readyState < 2) {
        setFaceMessage('Camera not ready.')
        return
      }

      await ensureFaceModel()
      const detections = await modelRef.current.estimateFaces(videoRef.current, false)
      if (!detections.length) {
        setIsFaceVerified(false)
        setFaceSnapshotHash('')
        setFacePreview('')
        setFaceMessage(t.noFace)
        return
      }

      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      canvas.width = videoRef.current.videoWidth
      canvas.height = videoRef.current.videoHeight
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
      const snapshot = canvas.toDataURL('image/jpeg', 0.9)
      const snapshotHash = await sha256Text(snapshot)

      setFacePreview(snapshot)
      setFaceSnapshotHash(snapshotHash)
      setIsFaceVerified(true)
      setFaceMessage(t.faceOk)
    } catch (error) {
      setFaceMessage(error.message)
      setIsFaceVerified(false)
    }
  }

  async function markAttendance() {
    try {
      setTxHash('')
      setStatus('')
      if (!provider || !walletAddress) {
        setStatus(t.missingWallet)
        return
      }
      if (!isSepolia) {
        setStatus(t.wrongNetwork)
        return
      }
      if (!workerId.trim() || !geo || !isFaceVerified || !contractAddress.trim()) {
        setStatus(t.missingInputs)
        return
      }
      const duplicateWorkerId = checkFaceDuplicate(faceSnapshotHash, workerId)
      if (duplicateWorkerId) {
        setStatus(`${t.faceDuplicate} (Previously: ${duplicateWorkerId})`)
        return
      }

      setIsLoading(true)
      const signer = await provider.getSigner()
      const contract = getContract(signer)

      const payload = {
        workerId: workerId.trim(),
        attendanceDate,
        geo,
        walletAddress,
        faceSnapshotHash,
        clientTs: new Date().toISOString(),
      }
      const recordHash = await sha256Text(JSON.stringify(payload))

      const tx = await contract.recordAttendanceHash(workerId.trim(), attendanceDate, recordHash)
      const receipt = await tx.wait()

      saveFaceToRegistry(faceSnapshotHash, workerId.trim())
      setTxHash(receipt.hash)
      setStatus('Attendance stored on blockchain.')
      await fetchAttendanceHistory()
    } catch (error) {
      setStatus(error.shortMessage || error.message)
    } finally {
      setIsLoading(false)
    }
  }

  async function fetchAttendanceHistory() {
    try {
      setStatus('')
      if (!provider) {
        setStatus(t.missingWallet)
        return
      }
      if (!workerId.trim()) {
        setStatus('Worker ID is required.')
        return
      }
      const contract = getContract(provider)
      const response = await contract.getAttendanceHash(workerId.trim())
      const normalized = response.map((item) => ({
        workerId: item.workerId,
        attendanceDate: item.attendanceDate,
        recordHash: item.recordHash,
        timestamp: Number(item.timestamp),
      }))
      setRecords(normalized)
      setStatus(`Fetched ${normalized.length} record(s).`)
    } catch (error) {
      setStatus(error.shortMessage || error.message)
    }
  }

  return (
    <main className="portal">
      <section className="title-card">
        <div>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>
        <div className="lang-toggle" role="group" aria-label="language toggle">
          <button
            className={language === 'en' ? 'active' : ''}
            onClick={() => setLanguage('en')}
          >
            {copy.en.english}
          </button>
          <button
            className={language === 'hi' ? 'active' : ''}
            onClick={() => setLanguage('hi')}
          >
            {copy.hi.hindi}
          </button>
        </div>
      </section>

      <section className="grid-layout">
        <article className="card">
          <h2>{t.wallet}</h2>
          <div className="action-row">
            <button onClick={connectWallet}>{t.connectWallet}</button>
            <button onClick={switchToSepolia}>{t.switchSepolia}</button>
          </div>
          <p>
            {t.connectedAs}: <span>{walletAddress || '-'}</span>
          </p>
          <p>
            {t.network}: <span>{chainId ? chainId.toString() : '-'}</span>
          </p>
        </article>

        <article className="card">
          <h2>{t.contract}</h2>
          <input
            value={contractAddress}
            onChange={(event) => setContractAddress(event.target.value)}
            placeholder={t.contractHint}
          />
          <label>{t.workerId}</label>
          <input value={workerId} onChange={(event) => setWorkerId(event.target.value)} />
          <label>{t.attendanceDate}</label>
          <input
            type="date"
            value={attendanceDate}
            onChange={(event) => setAttendanceDate(event.target.value)}
          />
        </article>

        <article className="card">
          <h2>{t.location}</h2>
          <button onClick={captureLocation}>{t.captureLocation}</button>
          <div className="meta-box">
            <p>
              {t.lat}: {geo ? geo.latitude.toFixed(6) : '-'}
            </p>
            <p>
              {t.lng}: {geo ? geo.longitude.toFixed(6) : '-'}
            </p>
            <p>
              {t.accuracy}: {geo ? `${geo.accuracy.toFixed(2)} m` : '-'}
            </p>
          </div>
        </article>

        <article className="card">
          <h2>{t.camera}</h2>
          <div className="action-row">
            <button onClick={startCamera}>{t.startCamera}</button>
            <button onClick={verifyFace}>{t.verifyFace}</button>
          </div>
          <video ref={videoRef} autoPlay muted playsInline className="camera-frame" />
          <canvas ref={canvasRef} className="hidden-canvas" />
          {facePreview ? <img src={facePreview} alt="face preview" className="face-preview" /> : null}
          <p>{faceMessage}</p>
        </article>
      </section>

      <section className="card full-width">
        <div className="action-row">
          <button onClick={markAttendance} disabled={!canMarkAttendance || isLoading}>
            {isLoading ? t.loading : t.markAttendance}
          </button>
          <button onClick={fetchAttendanceHistory}>{t.fetchHistory}</button>
        </div>
        <p>
          {t.status}: <span>{status || '-'}</span>
        </p>
        <p>
          {t.txHash}: <span>{txHash || '-'}</span>
        </p>
        <p>
          Face Snapshot Hash: <span>{faceSnapshotHash || '-'}</span>
        </p>
      </section>

      <section className="card full-width">
        <h2>{t.history}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.workerId}</th>
                <th>{t.date}</th>
                <th>{t.recordHash}</th>
                <th>{t.timestamp}</th>
              </tr>
            </thead>
            <tbody>
              {records.length ? (
                records.map((record, index) => (
                  <tr key={`${record.recordHash}-${index}`}>
                    <td>{record.workerId}</td>
                    <td>{record.attendanceDate}</td>
                    <td className="mono">{record.recordHash}</td>
                    <td>
                      {record.timestamp
                        ? new Date(record.timestamp * 1000).toLocaleString()
                        : '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4">No records</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default App
