# MNREGA Attendance Portal (English + Hindi)

Blockchain-based worker attendance portal using:

- Ethereum Sepolia for immutable attendance hash storage
- Geolocation capture for attendance location proof
- Browser webcam face verification before attendance marking
- Bilingual UI toggle: English and Hindi

## Contract Integration

The app is wired to your provided ABI and expects a deployed Sepolia contract address at runtime.

Functions used:

- `recordAttendanceHash(workerId, attendanceDate, recordHash)`
- `getAttendanceHash(workerId)`

## Run Locally

1. Install dependencies:

	`npm install`

2. Start development server:

	`npm run dev`

3. Build for production:

	`npm run build`

## Usage Flow

1. Connect MetaMask wallet.
2. Switch wallet network to Sepolia.
3. Enter contract address and worker ID.
4. Capture current geolocation.
5. Start camera and verify face.
6. Mark attendance on blockchain.
7. Fetch worker history from contract.

## Notes

- Keep MetaMask unlocked and funded with Sepolia test ETH.
- Face verification in this version checks live face presence and hashes the captured snapshot.
- Record hash sent on-chain includes worker ID, date, geo coordinates, wallet, face snapshot hash, and client timestamp.
