import './App.css'

function App() {

  return (
    <div className="min-h-screen grid grid-cols-5">

      {/* NAVY */}
      <div className="bg-navy flex items-center justify-center">
        <p className="text-white text-2xl font-bold">
          #2F416D
        </p>
      </div>

      {/* TEAL */}
      <div className="bg-teal flex items-center justify-center">
        <p className="text-white text-2xl font-bold">
          #587C8D
        </p>
      </div>

      {/* SKY */}
      <div className="bg-sky flex items-center justify-center">
        <p className="text-navy text-2xl font-bold">
          #CBD9E6
        </p>
      </div>

      {/* BEIGE */}
      <div className="bg-beige flex items-center justify-center">
        <p className="text-navy text-2xl font-bold">
          #F5EFEB
        </p>
      </div>

      {/* WHITE */}
      <div className="bg-white flex items-center justify-center border-l border-gray-300">
        <p className="text-navy text-2xl font-bold">
          #FFFFFF
        </p>
      </div>

    </div>
  )
}

export default App