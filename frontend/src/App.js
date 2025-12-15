import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [fileEstrutura, setFileEstrutura] = useState(null);
  const [fileTickets, setFileTickets] = useState(null);
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState([]);

  const handleUpload = async (file, endpoint, tipo) => {
    if (!file) {
      alert("Selecione um arquivo CSV.");
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    setLoading(true);
    setLog([]); 

    try {
      const response = await axios.post(`http://localhost:3001/${endpoint}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setLog(response.data);
    } catch (error) {
      console.error(error);
      alert("Erro na conexão com o Backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="compact-header">
        <h1>Desafio ServiceDesk Plus</h1>
        <p>Importação via API (Node.js + React)</p>
      </header>

      <div className="main-container">
        
        {/* Card 1 */}
        <div className="card compact-card">
          <h3>1. Estrutura (Cat > Sub > Item)</h3>
          <input type="file" accept=".csv" onChange={(e) => setFileEstrutura(e.target.files[0])} />
          <button disabled={loading} onClick={() => handleUpload(fileEstrutura, 'upload-csv', 'Estrutura')}>
            {loading ? 'Processando...' : 'Enviar CSV Estrutura'}
          </button>
        </div>

        {/* Card 2 */}
        <div className="card compact-card">
          <h3>2. Tickets (Requests)</h3>
          <input type="file" accept=".csv" onChange={(e) => setFileTickets(e.target.files[0])} />
          <button disabled={loading} className="btn-ticket" onClick={() => handleUpload(fileTickets, 'upload-tickets', 'Tickets')}>
            {loading ? 'Processando...' : 'Enviar CSV Tickets'}
          </button>
        </div>
      </div>

      <div className="log-area compact-log">
        {log.length > 0 ? (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Ref (Assunto/Cat)</th>
                  <th>Status</th>
                  <th>Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {log.map((item, index) => (
                  <tr key={index} className={item.resultado?.status === 'Erro' || item.status?.includes('Falha') ? 'row-error' : 'row-success'}>
                    <td>{item.linha.assunto || item.linha.categoria}</td>
                    <td>{item.resultado?.status || item.status}</td>
                    <td><small>{item.resultado?.id || item.resultado?.msg || JSON.stringify(item)}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="placeholder-log">Os resultados do processamento aparecerão aqui.</p>
        )}
      </div>
    </div>
  );
}

export default App;