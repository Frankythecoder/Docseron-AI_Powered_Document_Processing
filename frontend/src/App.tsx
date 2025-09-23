import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Container, Box, Paper, LinearProgress, Alert, Card, CardContent, CardMedia, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ListAltIcon from '@mui/icons-material/ListAlt';
import DescriptionIcon from '@mui/icons-material/Description';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Grid from '@mui/material/Grid';


function UploadDocument() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const pollTaskStatus = async (taskId: string) => {
    setStatus('Processing...');
    try {
      const poll = async () => {
        const res = await axios.get(`/scanner/task_status/${taskId}/`);
        if (res.data.status === 'SUCCESS') {
          setStatus('Document processed!');
        } else if (res.data.status === 'FAILURE') {
          setStatus('Processing failed.');
        } else {
          setTimeout(poll, 2000);
        }
      };
      poll();
    } catch (err) {
      setStatus('Error checking task status.');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a file.');
      return;
    }
    setUploading(true);
    setProgress(0);
    setStatus(null);
    setError(null);
    const formData = new FormData();
    formData.append('image', selectedFile);
    try {
      const res = await axios.post('/scanner/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });
      setUploading(false);
      setProgress(100);
      setStatus('Processing...');
      pollTaskStatus(res.data.task_id);
    } catch (err: any) {
      setUploading(false);
      setError('Upload failed. Please try again.');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
      <Paper elevation={6} sx={{ p: 5, width: '100%', borderRadius: 4, boxShadow: 6, background: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)' }}>
        <Typography variant="h4" color="primary" fontWeight={700} align="center" gutterBottom>
          Upload Document
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 3, color: 'text.secondary' }}>
          Select an image or PDF to extract text using AI.
        </Typography>
        <form onSubmit={handleUpload} style={{ width: '100%' }}>
          <Grid container spacing={2} alignItems="center" justifyContent="center">
            <Grid item xs={12} sm={8}>
              <Button
                variant="outlined"
                component="label"
                startIcon={<UploadFileIcon />}
                fullWidth
                color="secondary"
                sx={{ fontWeight: 600, py: 1.5 }}
                disabled={uploading}
              >
                {selectedFile ? 'Change File' : 'Choose File'}
                <input
                  type="file"
                  hidden
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                />
              </Button>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                sx={{ fontWeight: 600, py: 1.5 }}
                disabled={uploading || !selectedFile}
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </Grid>
            {selectedFile && (
              <Grid item xs={12}>
                <Typography variant="body2" align="center" sx={{ color: 'text.secondary' }}>
                  Selected: <b>{selectedFile.name}</b>
                </Typography>
              </Grid>
            )}
            {uploading && (
              <Grid item xs={12}>
                <LinearProgress sx={{ mt: 1, borderRadius: 2, height: 8 }} value={progress} variant="determinate" />
              </Grid>
            )}
            {status && (
              <Grid item xs={12}>
                <Alert sx={{ mt: 2 }} severity="info">{status}</Alert>
              </Grid>
            )}
            {error && (
              <Grid item xs={12}>
                <Alert sx={{ mt: 2 }} severity="error">{error}</Alert>
              </Grid>
            )}
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}

function DocumentList() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    axios.get('/scanner/documents/', { headers: { Accept: 'application/json' } })
      .then(res => {
        setDocuments(res.data.documents);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to fetch documents.');
        setLoading(false);
      });
  }, []);

  return (
    <Container maxWidth="lg" sx={{ minHeight: '70vh' }}>
      <Box p={2}>
        <Typography variant="h4" color="secondary" fontWeight={700} align="center" gutterBottom>
          Document List
        </Typography>
        {loading && <LinearProgress sx={{ mb: 2 }} />}
        {error && <Alert severity="error">{error}</Alert>}
        <Grid container spacing={4} justifyContent="center">
          {documents.map(doc => (
            <Grid item xs={12} sm={6} md={4} key={doc.id}>
              <Card sx={{ borderRadius: 4, boxShadow: 6, background: 'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)', minHeight: 320, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                {doc.image_url && (doc.image_url.toLowerCase().endsWith('.pdf') ? (
                  <CardContent sx={{ textAlign: 'center', pt: 4 }}>
                    <DescriptionIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
                    <Typography variant="body2">PDF File</Typography>
                    <Button href={doc.image_url} target="_blank" rel="noopener" variant="outlined" color="primary" sx={{ mt: 1 }}>
                      View PDF
                    </Button>
                  </CardContent>
                ) : (
                  <CardMedia
                    component="img"
                    height="180"
                    image={doc.image_url}
                    alt={doc.file_name}
                    sx={{ objectFit: 'cover', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
                  />
                ))}
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>ID: {doc.id}</Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Extracted Text: {doc.extracted_text?.slice(0, 80) || 'None'}{doc.extracted_text && doc.extracted_text.length > 80 ? '...' : ''}
                  </Typography>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Button
                      component={Link}
                      to={`/detail/${doc.id}`}
                      variant="contained"
                      color="primary"
                      startIcon={<DescriptionIcon />}
                      sx={{ fontWeight: 600, flex: 1, mr: 1 }}
                    >
                      Details
                    </Button>
                    {doc.image_url && doc.image_url.toLowerCase().endsWith('.pdf') && (
                      <Button
                        href={doc.image_url}
                        target="_blank"
                        rel="noopener"
                        variant="outlined"
                        color="secondary"
                        sx={{ fontWeight: 600, flex: 1 }}
                      >
                        PDF
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        {(!loading && documents.length === 0) && <Alert severity="info" sx={{ mt: 4, fontWeight: 600 }}>No documents available.</Alert>}
      </Box>
    </Container>
  );
}

function DocumentDetail() {
  const { id } = useParams();
  const [doc, setDoc] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    axios.get(`/scanner/documents/${id}/`, { headers: { Accept: 'application/json' } })
      .then(res => {
        setDoc(res.data);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to fetch document.');
        setLoading(false);
      });
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.post(`/scanner/documents/${id}/delete/`);
      setDeleting(false);
      setDeleteDialog(false);
      navigate('/list');
    } catch {
      setError('Failed to delete document.');
      setDeleting(false);
    }
  };

  if (loading) return <LinearProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!doc) return null;

  return (
    <Container maxWidth="md" sx={{ minHeight: '70vh' }}>
      <Box p={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/list')} sx={{ mb: 3, fontWeight: 600 }} color="secondary" variant="outlined">
          Back to List
        </Button>
        <Paper elevation={6} sx={{ p: 5, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)' }}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={5}>
              <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%">
                {doc.image_url && (doc.image_url.toLowerCase().endsWith('.pdf') ? (
                  <Box width="100%" mt={2}>
                    <iframe src={doc.image_url} title="PDF Document" width="100%" height="320px" style={{ border: 'none', borderRadius: 8, background: '#f5f5f5' }} />
                  </Box>
                ) : (
                  <Box mt={2}>
                    <img src={doc.image_url} alt={doc.file_name} style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 8, boxShadow: '0 2px 12px #ccc' }} />
                  </Box>
                ))}
              </Box>
            </Grid>
            <Grid item xs={12} md={7}>
              <Typography variant="h4" color="primary" fontWeight={700} gutterBottom>
                Document Detail
              </Typography>
              <Typography variant="subtitle1" sx={{ mb: 1 }}><b>ID:</b> {doc.id}</Typography>
              <Typography variant="subtitle2" sx={{ mb: 2 }}><b>File Name:</b> {doc.file_name}</Typography>
              <Box mt={2}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>Extracted Text</Typography>
                <Paper variant="outlined" sx={{ background: '#f5f5f5', p: 2, borderRadius: 2, minHeight: 120 }}>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>{doc.extracted_text || 'None'}</Typography>
                </Paper>
              </Box>
              <Box mt={4} display="flex" justifyContent="flex-end">
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteDialog(true)}
                  disabled={deleting}
                  sx={{ fontWeight: 600, px: 4, py: 1.5 }}
                >
                  Delete Document
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Paper>
        <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
          <DialogTitle>Delete Document</DialogTitle>
          <DialogContent>Are you sure you want to delete this document?</DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog(false)} disabled={deleting}>Cancel</Button>
            <Button onClick={handleDelete} color="error" disabled={deleting}>Delete</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
}

function App() {
  return (
    <Router>
      <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' }}>
        <AppBar position="static" color="primary" sx={{ background: 'linear-gradient(90deg, #1976d2 0%, #21cbf3 100%)' }}>
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: 1 }}>
              AI Exams
            </Typography>
            <Button color="inherit" component={Link} to="/upload" startIcon={<UploadFileIcon />}>Upload</Button>
            <Button color="inherit" component={Link} to="/list" startIcon={<ListAltIcon />}>Documents</Button>
          </Toolbar>
        </AppBar>
        <Container maxWidth="md" sx={{ mt: 6, mb: 4 }}>
          <Routes>
            <Route path="/upload" element={<UploadDocument />} />
            <Route path="/list" element={<DocumentList />} />
            <Route path="/detail/:id" element={<DocumentDetail />} />
            <Route path="*" element={<UploadDocument />} />
          </Routes>
        </Container>
      </Box>
    </Router>
  );
}

export default App;
