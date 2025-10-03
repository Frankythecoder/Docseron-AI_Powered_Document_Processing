import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { Typography, Button, Container, Box, Paper, LinearProgress, Alert, Card, CardContent, CardMedia, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Chip, Accordion, AccordionSummary, AccordionDetails, GlobalStyles } from '@mui/material';
import ListAltIcon from '@mui/icons-material/ListAlt';
import DescriptionIcon from '@mui/icons-material/Description';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DownloadIcon from '@mui/icons-material/Download';
import EditIcon from '@mui/icons-material/Edit';
import { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Grid from '@mui/material/Grid';


const PaperNavbarFixed = () => (
  <Paper
    elevation={4}
    sx={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      zIndex: 1300, // above content
      background: 'linear-gradient(90deg, #08000cff 0%, #300047ff 100%)',
      p: 2
    }}
  >
    <Box display="flex" alignItems="center" justifyContent="space-between">
      <Box display="flex" alignItems="center">
        <DescriptionIcon sx={{ mr: 1, color: '#ffffffff' }} />
        <Typography variant="h4" sx={{
          fontWeight: 700,
          letterSpacing: 1,
          fontFamily: 'serif',
          background: 'linear-gradient(45deg, #9900ffff, #ffffffff)',
          '-webkit-background-clip': 'text',
          '-webkit-text-fill-color': 'transparent',
          backgroundClip: 'text',
          textFillColor: 'transparent'
        }}>
          Docseron
        </Typography>
      </Box>
      <Box>
        <Button sx={{ color: 'white' }} component={Link} to="/upload" startIcon={<UploadFileIcon />}>Upload</Button>
        <Button sx={{ color: 'white' }} component={Link} to="/list" startIcon={<ListAltIcon />}>Documents</Button>
        <Button sx={{ color: 'white' }} component={Link} to="/text-analysis" startIcon={<AnalyticsIcon />}>Document Comparison</Button>
        <Button sx={{ color: 'white' }} component={Link} to="/document-evaluator" startIcon={<AnalyticsIcon />}>Document Evaluator</Button>
        <Button sx={{ color: 'white' }} component={Link} to="/document-enhancer" startIcon={<EditIcon />}>Document Enhancer</Button>
      </Box>
    </Box>
  </Paper>
);


const ContainerRoot: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Container
    maxWidth="xl"
    sx={{
      position: 'relative',
      top: '80px',              // push below navbar
      mb: 4,
      p: 3,
      borderRadius: 4,     // optional
      minHeight: 'calc(100vh - 100px)',   // fill screen below navbar
      overflowY: 'auto'                   // scroll if content is too large
    }}
  >
    {children}
  </Container>
);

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
          setStatus('Document processed go to the Documents tab to view your results!');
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
    <Container maxWidth="xl" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', px: 6 }}>
      <Paper elevation={6} sx={{ p: 5, width: '100%', borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)' }}>
        <Typography variant="h4" color="#0066ffff" fontWeight={700} align="center" gutterBottom>
          Upload Document
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 3, color: '#000000ff' }}>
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
                color="primary"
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
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Box p={2}>
        <Typography variant="h4" color="secondary" fontWeight={700} align="center" gutterBottom>
          Document List
        </Typography>
        {loading && <LinearProgress sx={{ mb: 2 }} />}
        {error && <Alert severity="error">{error}</Alert>}
        <Grid container spacing={4} justifyContent="center">
          {documents.map(doc => (
            <Grid item xs={12} sm={6} md={4} key={doc.id}>
              <Card sx={{ borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)', minHeight: 320, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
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
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Box p={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/list')} sx={{ mb: 3, fontWeight: 600 }} color="secondary" variant="outlined">
          Back to List
        </Button>
        <Paper elevation={6} sx={{ p: 5, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)' }}>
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
              <Box mt={4} display="flex" justifyContent="flex-end" gap={2}>
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<DownloadIcon />}
                  href={`/scanner/documents/${id}/download/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ fontWeight: 600, px: 4, py: 1.5 }}
                >
                  Download PDF
                </Button>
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

function TextAnalysis() {
  const [extractedText, setExtractedText] = useState<string>('');
  const [correctText, setCorrectText] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!extractedText.trim() || !correctText.trim()) {
      setError('Please enter both extracted text and correct reference text.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await axios.post('/scanner/analyze-text/', {
        extracted_text: extractedText.trim(),
        correct_text: correctText.trim()
      });

      setAnalyzing(false);
      setSuccess('Text comparison started! Redirecting to results...');

      setTimeout(() => {
        navigate(`/analysis/${response.data.analysis_id}`);
      }, 2000);

    } catch (err: any) {
      setAnalyzing(false);
      setError(err.response?.data?.error || 'Analysis failed. Please try again.');
    }
  };

  return (
    <Container
      maxWidth="xl"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        px: 6
      }}
    >
      <Paper
        elevation={6}
        sx={{
          p: 8,
          borderRadius: 6,
          boxShadow: 6,
          minWidth: '75%',
          minHeight: '65vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background:'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)'
        }}
      >
        <Typography variant="h4" color="primary" fontWeight={700} align="center" gutterBottom>
          Text Comparison
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 3, color: 'text.secondary' }}>
          Paste two texts to compare them and find out which is more professional and better using AI.
        </Typography>

        <form onSubmit={handleAnalyze}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>Text A</Typography>
              <TextField
                multiline
                rows={8}  // adjusted to match Document Evaluator
                fullWidth
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                disabled={analyzing}
                label="Paste text A here"
                placeholder="Paste the first text here..."
                InputProps={{
                  sx: { fontSize: '1rem', p: 4, fontFamily: 'monospace' } // added monospace font
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>Text B</Typography>
              <TextField
                multiline
                rows={8} // adjusted to match Document Evaluator
                fullWidth
                value={correctText}
                onChange={(e) => setCorrectText(e.target.value)}
                disabled={analyzing}
                label="Paste text B here"
                placeholder="Paste the second text here..."
                InputProps={{
                  sx: { fontSize: '1rem', p: 4, fontFamily: 'monospace' } // added monospace font
                }}
              />
            </Grid>
          </Grid>

          <Box display="flex" justifyContent="center" gap={2} sx={{ mt: 4 }}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              startIcon={<AnalyticsIcon />}
              disabled={analyzing || !extractedText.trim() || !correctText.trim()}
              sx={{ fontWeight: 600, px: 5, py: 2 }}
            >
              {analyzing ? 'Comparing...' : 'Compare Texts'}
            </Button>

            <Button
              variant="outlined"
              color="secondary"
              component={Link}
              to="/analysis-list"
              startIcon={<ListAltIcon />}
              sx={{ fontWeight: 600, px: 5, py: 2 }}
            >
              View History
            </Button>
          </Box>

          {analyzing && (
            <Box sx={{ mt: 3 }}>
              <LinearProgress sx={{ borderRadius: 2, height: 10 }} />
              <Typography variant="body2" align="center" sx={{ mt: 1, color: 'text.secondary' }}>
                AI is comparing the documents...
              </Typography>
            </Box>
          )}

          {success && (
            <Alert severity="success" sx={{ mt: 3 }}>
              {success}
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 3 }}>
              {error}
            </Alert>
          )}
        </form>
      </Paper>
    </Container>
  );
}


function AnalysisDetail() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const response = await axios.get(`/scanner/analyses/${id}/`);
        setAnalysis(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch analysis.');
        setLoading(false);
      }
    };

    fetchAnalysis();
    
    // Poll for updates if analysis is not complete
    const interval = setInterval(() => {
      if (analysis && !analysis.analyzed_text) {
        fetchAnalysis();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, analysis]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.post(`/scanner/analyses/${id}/delete/`);
      setDeleting(false);
      setDeleteDialog(false);
      navigate('/analysis-list');
    } catch {
      setError('Failed to delete analysis.');
      setDeleting(false);
    }
  };

  if (loading) return <LinearProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!analysis) return null;

  const isComplete = analysis.analyzed_text;

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh' }}>
      <Box p={0}>
        <Button 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate('/analysis-list')} 
          sx={{ mb: 3, fontWeight: 600 }} 
          color="secondary" 
          variant="outlined"
        >
          Back to Analysis List
        </Button>

        <Paper elevation={6} sx={{ p: 4, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)' }}>
          <Typography variant="h4" color="primary" fontWeight={700} gutterBottom>
            Document Comparison Results
          </Typography>
          
          {!isComplete && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <LinearProgress sx={{ flexGrow: 1, height: 6, borderRadius: 3 }} />
                <Typography variant="body2">Analyzing...</Typography>
              </Box>
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Extracted Text */}
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DescriptionIcon color="primary" />
                  Text A
                </Typography>
                {analysis.original_document && (
                  <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>
                    From Document ID: {analysis.original_document.id} - {analysis.original_document.file_name}
                  </Typography>
                )}
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                  {analysis.original_text}
                </Typography>
              </Paper>
            </Grid>

            {/* Correct Reference Text */}
            {analysis.correct_text && (
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircleIcon color="success" />
                    Text B
                  </Typography>
                  {analysis.correct_document && (
                    <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>
                      From Document ID: {analysis.correct_document.id} - {analysis.correct_document.file_name}
                    </Typography>
                  )}
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {analysis.correct_text}
                  </Typography>
                </Paper>
              </Grid>
            )}



            {/* Preferred Text */}
            {analysis.analyzed_text && (
              <Grid item xs={12} md={analysis.correct_text ? 4 : 6}>
                <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircleIcon color="success" />
                    Preferred Text
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {analysis.analyzed_text}
                  </Typography>
                </Paper>
              </Grid>
            )}

            {/* Actions */}
            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end" gap={2}>
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteDialog(true)}
                  disabled={deleting}
                  sx={{ fontWeight: 600 }}
                >
                  Delete Analysis
                </Button>
              </Box>
            </Grid>

            {/* Comparison Explanation */}
            {isComplete && analysis.comparison_explanation && (
              <Grid item xs={12}>
                <Paper variant="outlined" sx={{ p: 3, mt: 3, backgroundColor: '#f9f9f9', maxHeight: 300, overflow: 'auto' }}>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <DescriptionIcon color="primary" />
                    Comparison Explanation
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {analysis.comparison_explanation}
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </Paper>

        <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
          <DialogTitle>Delete Analysis</DialogTitle>
          <DialogContent>Are you sure you want to delete this analysis?</DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog(false)} disabled={deleting}>Cancel</Button>
            <Button onClick={handleDelete} color="error" disabled={deleting}>Delete</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
}

function EvaluationDetail() {
  const { id } = useParams();
  const [evaluation, setEvaluation] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEvaluation = async () => {
      try {
        const response = await axios.get(`/scanner/evaluations/${id}/`);
        setEvaluation(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch evaluation.');
        setLoading(false);
      }
    };

    fetchEvaluation();

    // Poll for updates if evaluation is not complete
    const interval = setInterval(() => {
      if (evaluation && !evaluation.evaluation_summary) {
        fetchEvaluation();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, evaluation]);

  if (loading) return <LinearProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!evaluation) return null;

  const isComplete = evaluation.evaluation_summary;

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh' }}>
      <Box p={0}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/document-evaluator')}
          sx={{ mb: 3, fontWeight: 600 }}
          color="secondary"
          variant="outlined"
        >
          Back to Document Evaluator
        </Button>

        <Paper elevation={6} sx={{ p: 4, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)' }}>
          <Typography variant="h4" color="primary" fontWeight={700} gutterBottom>
            Document Evaluation Results
          </Typography>

          {!isComplete && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <LinearProgress sx={{ flexGrow: 1, height: 6, borderRadius: 3 }} />
                <Typography variant="body2">Evaluating...</Typography>
              </Box>
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Text A */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DescriptionIcon color="primary" />
                  Text A
                </Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                  {evaluation.text_a}
                </Typography>
              </Paper>
            </Grid>

            {/* Text B */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon color="success" />
                  Text B
                </Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                  {evaluation.text_b}
                </Typography>
              </Paper>
            </Grid>

            {/* Differences Found */}
            {isComplete && evaluation.differences_found && evaluation.differences_found.length > 0 && (
              <Grid item xs={12}>
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="h6" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ErrorIcon color="warning" />
                      Differences and errors found ({evaluation.differences_found.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {evaluation.differences_found.map((difference: any, index: number) => (
                        <Grid item xs={12} key={index}>
                          <Card variant="outlined" sx={{ p: 2 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                              <Chip label={difference.type || 'Difference'} color="warning" size="small" />
                            </Box>
                            {difference.extracted && (
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                <strong>Text A:</strong> "{difference.extracted}"
                              </Typography>
                            )}
                            {difference.correct && (
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                <strong>Text B:</strong> "{difference.correct}"
                              </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                              {difference.explanation}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              </Grid>
            )}

            {/* Marks Obtained */}
            {isComplete && evaluation.marks_obtained !== null && evaluation.marks_obtained !== undefined && (() => {
              const marks = evaluation.marks_obtained;
              const totalMarks = evaluation.total_marks || 10;
              
              // Calculate percentage to determine color
              const percentage = (marks / totalMarks) * 100;
              let backgroundColor, borderColor, titleColor, scoreColor;
              
              if (percentage < 40) {
                // Red for poor performance (0-39%)
                backgroundColor = '#ffebee';
                borderColor = '#f44336';
                titleColor = '#c62828';
                scoreColor = '#b71c1c';
              } else if (percentage < 70) {
                // Yellow/Orange for average performance (40-69%)
                backgroundColor = '#fff8e1';
                borderColor = '#ffa726';
                titleColor = '#f57c00';
                scoreColor = '#e65100';
              } else {
                // Green for good performance (70-100%)
                backgroundColor = '#e8f5e9';
                borderColor = '#4caf50';
                titleColor = '#2e7d32';
                scoreColor = '#1b5e20';
              }
              
              return (
                <Grid item xs={12}>
                  <Paper 
                    variant="outlined" 
                    sx={{ 
                      p: 3, 
                      mt: 3, 
                      backgroundColor, 
                      border: `2px solid ${borderColor}`,
                      textAlign: 'center'
                    }}
                  >
                    <Typography variant="h5" fontWeight={700} sx={{ mb: 1, color: titleColor }}>
                      Final Evaluation Score
                    </Typography>
                    <Typography variant="h3" fontWeight={800} sx={{ color: scoreColor }}>
                      {marks} / {totalMarks}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                      Text A scored {marks} marks out of {totalMarks} when compared to Text B
                    </Typography>
                  </Paper>
                </Grid>
              );
            })()}

            {/* Evaluation Summary */}
            {isComplete && evaluation.evaluation_summary && (
              <Grid item xs={12}>
                <Paper variant="outlined" sx={{ p: 3, mt: 3, backgroundColor: '#f9f9f9', maxHeight: 300, overflow: 'auto' }}>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <DescriptionIcon color="primary" />
                    Evaluation Summary
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {evaluation.evaluation_summary}
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
}

function AnalysisList() {
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalyses = async () => {
      try {
        const response = await axios.get('/scanner/analyses/');
        setAnalyses(response.data.analyses);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch analyses.');
        setLoading(false);
      }
    };

    fetchAnalyses();
  }, []);

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Box p={2}>
        <Typography variant="h4" color="secondary" fontWeight={700} align="center" gutterBottom>
          Document Comparison History
        </Typography>
        
        <Box display="flex" justifyContent="center" mb={3}>
          <Button
            component={Link}
            to="/text-analysis"
            variant="contained"
            color="primary"
            startIcon={<AnalyticsIcon />}
            sx={{ fontWeight: 600, px: 4, py: 1.5 }}
          >
            New Analysis
          </Button>
        </Box>

        {loading && <LinearProgress sx={{ mb: 2 }} />}
        {error && <Alert severity="error">{error}</Alert>}
        
        <Grid container spacing={4} justifyContent="center">
          {analyses.map(analysis => (
            <Grid item xs={12} sm={6} md={4} key={analysis.id}>
              <Card sx={{ 
                borderRadius: 4, 
                boxShadow: 6, 
                background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)', 
                minHeight: 200, 
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'space-between' 
              }}>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                    Analysis #{analysis.id}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    {analysis.original_text}
                  </Typography>
                  <Typography variant="caption" sx={{ mb: 2, color: 'text.secondary' }}>
                    Created: {new Date(analysis.created_at).toLocaleDateString()}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    {analysis.has_results ? (
                      <Chip label="Complete" color="success" size="small" icon={<CheckCircleIcon />} />
                    ) : (
                      <Chip label="Processing" color="warning" size="small" />
                    )}
                  </Box>
                  <Button
                    component={Link}
                    to={`/analysis/${analysis.id}`}
                    variant="contained"
                    color="primary"
                    startIcon={<DescriptionIcon />}
                    fullWidth
                    sx={{ fontWeight: 600 }}
                  >
                    View Results
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        
        {(!loading && analyses.length === 0) && (
          <Alert severity="info" sx={{ mt: 4, fontWeight: 600 }}>
            No text analyses available. <Link to="/text-analysis">Create your first analysis</Link>
          </Alert>
        )}
      </Box>
    </Container>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [pathname]);

  return null;
}

function DocumentEnhancer() {
  const [text, setText] = useState<string>('');
  const [enhancedText, setEnhancedText] = useState<string>('');
  const [errorsFound, setErrorsFound] = useState<any[]>([]);
  const [enhancements, setEnhancements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEnhance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Please enter text to enhance.');
      return;
    }
    setLoading(true);
    setError(null);
    setEnhancedText('');
    setErrorsFound([]);
    setEnhancements([]);

    try {
      // Start enhancement task
      const startRes = await axios.post('/scanner/enhance-text/', { text: text.trim() });
      const taskId = startRes.data.task_id;

      // Poll for task result
      const poll = async () => {
        const res = await axios.get(`/scanner/enhance_task_status/${taskId}/`);
        if (res.data.status === 'SUCCESS') {
          setEnhancedText(res.data.enhancement.enhanced_text || '');
          setErrorsFound(res.data.enhancement.errors_found || []);
          setEnhancements(res.data.enhancement.enhancements || []);
          setLoading(false);
        } else if (res.data.status === 'FAILURE') {
          setError('Enhancement failed.');
          setLoading(false);
        } else {
          setTimeout(poll, 2000);
        }
      };
      poll();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Enhancement failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Card sx={{ mb: 3, backgroundColor: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)', boxShadow: 3, borderRadius: 4 }}>
          <CardContent sx={{ p: 3 }}>
            <Box p={2}>
              <Typography variant="h4" color="primary" fontWeight={700} gutterBottom>
                Document Enhancer
              </Typography>
              <Typography variant="subtitle1" sx={{ mb: 3, color: 'text.secondary' }}>
                Enhance your text to be more professional and grammatically correct using AI.
              </Typography>

                  <form onSubmit={handleEnhance}>
                    <TextField
                      label="Input Text"
                      multiline
                      rows={8}
                      fullWidth
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      disabled={loading}
                      placeholder="Paste or type text here to enhance..."
                      sx={{ mb: 3 }}
                    />
                    <Box display="flex" justifyContent="center" gap={2}>
                      <Button
                        type="submit"
                        variant="contained"
                        color="primary"
                        disabled={loading || !text.trim()}
                        sx={{ fontWeight: 600, px: 5, py: 1.5 }}
                      >
                        {loading ? 'Enhancing...' : 'Enhance Text'}
                      </Button>

                      <Button
                        variant="outlined"
                        color="secondary"
                        component={Link}
                        to="/enhancement-list"
                        startIcon={<ListAltIcon />}
                        sx={{ fontWeight: 600, px: 5, py: 1.5 }}
                      >
                        View History
                      </Button>
                    </Box>
                  </form>

              {error && (
                <Alert severity="error" sx={{ mt: 3 }}>
                  {error}
                </Alert>
              )}

              {enhancedText && (
                <Card sx={{ mt: 4, backgroundColor: 'white', boxShadow: 3, borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Enhanced Text
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2, whiteSpace: 'pre-line', backgroundColor: '#f5f5f5' }}>
                      {enhancedText}
                    </Paper>
                  </CardContent>
                </Card>
              )}

              {errorsFound.length > 0 && (
                <Card sx={{ mt: 4, backgroundColor: 'white', boxShadow: 3, borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Errors Found ({errorsFound.length})
                    </Typography>
                    {errorsFound.map((error, index) => (
                      <Paper key={index} variant="outlined" sx={{ p: 2, mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {error.type}
                        </Typography>
                        <Typography variant="body2"><strong>Original:</strong> {error.original}</Typography>
                        <Typography variant="body2"><strong>Corrected:</strong> {error.corrected}</Typography>
                        <Typography variant="body2" color="text.secondary">{error.explanation}</Typography>
                      </Paper>
                    ))}
                  </CardContent>
                </Card>
              )}

              {enhancements.length > 0 && (
                <Card sx={{ mt: 4, backgroundColor: 'white', boxShadow: 3, borderRadius: 2 }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Enhancement Suggestions ({enhancements.length})
                    </Typography>
                    {enhancements.map((enhancement, index) => (
                      <Paper key={index} variant="outlined" sx={{ p: 2, mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {enhancement.type}
                        </Typography>
                        <Typography variant="body2"><strong>Suggestion:</strong> {enhancement.suggestion}</Typography>
                        <Typography variant="body2" color="text.secondary">{enhancement.explanation}</Typography>
                      </Paper>
                    ))}
                  </CardContent>
                </Card>
              )}
            </Box>
          </CardContent>
      </Card>
    </Container>
  );
}

function DocumentEvaluator() {
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [totalMarks, setTotalMarks] = useState<number>(10);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!textA.trim() || !textB.trim()) {
      setError('Please enter text in both fields.');
      return;
    }

    if (totalMarks <= 0) {
      setError('Total marks must be greater than 0.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await axios.post('/scanner/evaluate-texts/', {
        text_a: textA,
        text_b: textB,
        total_marks: totalMarks
      });

      const { task_id, evaluation_id } = response.data;

      // Poll for task completion
      const pollTask = async () => {
        try {
          const statusResponse = await axios.get(`/scanner/evaluation_task_status/${task_id}/`);
          const statusData = statusResponse.data;

          if (statusData.status === 'SUCCESS') {
            setAnalyzing(false);
            setSuccess('Document evaluation completed! Redirecting to results...');
            setTimeout(() => {
              navigate(`/evaluation/${evaluation_id}`);
            }, 2000);
          } else if (statusData.status === 'FAILURE') {
            setAnalyzing(false);
            setError(statusData.error || 'Evaluation failed. Please try again.');
          } else {
            // Still pending, continue polling
            setTimeout(pollTask, 2000);
          }
        } catch (pollErr: any) {
          setAnalyzing(false);
          setError('Failed to check evaluation status. Please try again.');
        }
      };

      // Start polling
      setTimeout(pollTask, 2000);

    } catch (err: any) {
      setAnalyzing(false);
      setError(err.response?.data?.error || 'Evaluation failed. Please try again.');
    }
  };

  return (
    <Container
      maxWidth="xl"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        px: 6
      }}
    >
      <Paper
        elevation={6}
        sx={{
          p: 8,
          borderRadius: 6,
          boxShadow: 6,
          minWidth: '75%',
          minHeight: '65vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)'
        }}
      >
        <Typography variant="h4" color="primary" fontWeight={700} align="center" gutterBottom>
          Document Evaluator
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 3, color: 'text.secondary' }}>
          Paste two texts to evaluate, find differences, changes, spelling errors and provide a final evaluation score based on the custom set total marks for evaluation using AI.
        </Typography>

        <form onSubmit={handleEvaluate}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>Text A</Typography>
              <TextField
                multiline
                rows={8}
                fullWidth
                value={textA}
                onChange={(e) => setTextA(e.target.value)}
                disabled={analyzing}
                label="Paste the text for evaluation here"
                placeholder="Paste or type the text to evaluate on..."
                sx={{ '& .MuiInputBase-root': { fontFamily: 'monospace' } }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 2 }}>Text B</Typography>
              <TextField
                multiline
                rows={8}
                fullWidth
                value={textB}
                onChange={(e) => setTextB(e.target.value)}
                disabled={analyzing}
                label="Paste the correct key text for reference here"
                placeholder="Paste or type the correct key text to refer to while evaluating..."
                sx={{ '& .MuiInputBase-root': { fontFamily: 'monospace' } }}
              />
            </Grid>

            <Grid item xs={12}>
              <Box display="flex" alignItems="center" justifyContent="center" gap={2}>
                <Typography variant="h6">Set the total marks for evaluation:</Typography>
                <TextField
                  type="number"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  disabled={analyzing}
                  inputProps={{ min: 1, max: 100, step: 1 }}
                  sx={{ width: '150px' }}
                  label="Total evaluation marks"
                />
              </Box>
            </Grid>
          </Grid>

          <Box display="flex" justifyContent="center" gap={2} sx={{ mt: 4 }}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              startIcon={<AnalyticsIcon />}
              disabled={analyzing || !textA.trim() || !textB.trim()}
              sx={{ fontWeight: 600, px: 5, py: 2 }}
            >
              {analyzing ? 'Evaluating...' : 'Evaluate Texts'}
            </Button>

            <Button
              variant="outlined"
              color="secondary"
              component={Link}
              to="/evaluation-list"
              startIcon={<ListAltIcon />}
              sx={{ fontWeight: 600, px: 5, py: 2 }}
            >
              View History
            </Button>
          </Box>

            {analyzing && (
              <Box sx={{ mt: 3 }}>
                <LinearProgress sx={{ borderRadius: 2, height: 10 }} />
                <Typography variant="body2" align="center" sx={{ mt: 1, color: 'text.secondary' }}>
                  AI is evaluating the texts...
                </Typography>
              </Box>
            )}

            {success && (
              <Alert severity="success" sx={{ mt: 3 }}>
                {success}
              </Alert>
            )}

            {error && (
              <Alert severity="error" sx={{ mt: 3 }}>
                {error}
              </Alert>
            )}
          </form>
      </Paper>
    </Container>
  );
}

function EvaluationList() {
  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; evaluationId: number | null }>({ open: false, evaluationId: null });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchEvaluations = async () => {
      try {
        const response = await axios.get('/scanner/evaluations/');
        setEvaluations(response.data.evaluations);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch evaluations.');
        setLoading(false);
      }
    };

    fetchEvaluations();
  }, []);

  const handleDelete = async () => {
    if (!deleteDialog.evaluationId) return;
    setDeleting(true);
    try {
      await axios.post(`/scanner/evaluations/${deleteDialog.evaluationId}/delete/`);
      setEvaluations(evaluations.filter(e => e.id !== deleteDialog.evaluationId));
      setDeleteDialog({ open: false, evaluationId: null });
    } catch {
      setError('Failed to delete evaluation.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Box p={2}>
        <Typography variant="h4" color="secondary" fontWeight={700} align="center" gutterBottom>
          Document Evaluation History
        </Typography>

        <Box display="flex" justifyContent="center" mb={3}>
          <Button
            component={Link}
            to="/document-evaluator"
            variant="contained"
            color="primary"
            startIcon={<AnalyticsIcon />}
            sx={{ fontWeight: 600, px: 4, py: 1.5 }}
          >
            New Evaluation
          </Button>
        </Box>

        {loading && <LinearProgress sx={{ mb: 2 }} />}
        {error && <Alert severity="error">{error}</Alert>}

        <Grid container spacing={4} justifyContent="center">
          {evaluations.map(evaluation => (
            <Grid item xs={12} sm={6} md={4} key={evaluation.id}>
              <Card sx={{
                borderRadius: 4,
                boxShadow: 6,
                background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)',
                minHeight: 200,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                    Evaluation #{evaluation.id}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Text A: {evaluation.text_a_preview}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Text B: {evaluation.text_b_preview}
                  </Typography>
                  <Typography variant="caption" sx={{ mb: 2, color: 'text.secondary' }}>
                    Created: {new Date(evaluation.created_at).toLocaleDateString()}
                  </Typography>
                  {evaluation.marks_obtained !== null && evaluation.marks_obtained !== undefined && (
                    <Box sx={{ mb: 2, p: 1.5, backgroundColor: '#ffffffff', borderRadius: 2, textAlign: 'center' }}>
                      <Typography variant="h6" fontWeight={700} sx={{ color: 'blue' }}>
                        Score: {evaluation.marks_obtained}/{evaluation.total_marks || 10}
                      </Typography>
                    </Box>
                  )}
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    {evaluation.has_results ? (
                      <Chip label="Complete" color="success" size="small" icon={<CheckCircleIcon />} />
                    ) : (
                      <Chip label="Processing" color="warning" size="small" />
                    )}
                  </Box>
                  <Box display="flex" gap={1}>
                    <Button
                      component={Link}
                      to={`/evaluation/${evaluation.id}`}
                      variant="contained"
                      color="primary"
                      startIcon={<DescriptionIcon />}
                      sx={{ fontWeight: 600, flex: 1 }}
                    >
                      View Results
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => setDeleteDialog({ open: true, evaluationId: evaluation.id })}
                      sx={{ fontWeight: 600 }}
                    >
                      Delete
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {(!loading && evaluations.length === 0) && (
          <Alert severity="info" sx={{ mt: 4, fontWeight: 600 }}>
            No evaluations available. <Link to="/document-evaluator">Create your first evaluation</Link>
          </Alert>
        )}

        <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, evaluationId: null })}>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography>Are you sure you want to delete this evaluation? This action cannot be undone.</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog({ open: false, evaluationId: null })}>Cancel</Button>
            <Button onClick={handleDelete} color="error" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
}

function EnhancementList() {
  const [enhancements, setEnhancements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; enhancementId: number | null }>({ open: false, enhancementId: null });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchEnhancements = async () => {
      try {
        const response = await axios.get('/scanner/enhancements/');
        setEnhancements(response.data.enhancements);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch enhancements.');
        setLoading(false);
      }
    };

    fetchEnhancements();
  }, []);

  const handleDelete = async () => {
    if (!deleteDialog.enhancementId) return;
    setDeleting(true);
    try {
      await axios.post(`/scanner/enhancements/${deleteDialog.enhancementId}/delete/`);
      setEnhancements(enhancements.filter(e => e.id !== deleteDialog.enhancementId));
      setDeleteDialog({ open: false, enhancementId: null });
    } catch {
      setError('Failed to delete enhancement.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh', px: 6 }}>
      <Box p={2}>
        <Typography variant="h4" color="secondary" fontWeight={700} align="center" gutterBottom>
          Document Enhancement History
        </Typography>

        <Box display="flex" justifyContent="center" mb={3}>
          <Button
            component={Link}
            to="/document-enhancer"
            variant="contained"
            color="primary"
            startIcon={<EditIcon />}
            sx={{ fontWeight: 600, px: 4, py: 1.5 }}
          >
            New Enhancement
          </Button>
        </Box>

        {loading && <LinearProgress sx={{ mb: 2 }} />}
        {error && <Alert severity="error">{error}</Alert>}

        <Grid container spacing={4} justifyContent="center">
          {enhancements.map(enhancement => (
            <Grid item xs={12} sm={6} md={4} key={enhancement.id}>
              <Card sx={{
                borderRadius: 4,
                boxShadow: 6,
                background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)',
                minHeight: 200,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                    Enhancement #{enhancement.id}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Original: {enhancement.original_text_preview}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Enhanced: {enhancement.enhanced_text_preview}
                  </Typography>
                  <Typography variant="caption" sx={{ mb: 2, color: 'text.secondary' }}>
                    Created: {new Date(enhancement.created_at).toLocaleDateString()}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    {enhancement.has_results ? (
                      <Chip label="Complete" color="success" size="small" icon={<CheckCircleIcon />} />
                    ) : (
                      <Chip label="Processing" color="warning" size="small" />
                    )}
                  </Box>
                  <Box display="flex" gap={1}>
                    <Button
                      component={Link}
                      to={`/enhancement/${enhancement.id}`}
                      variant="contained"
                      color="primary"
                      startIcon={<DescriptionIcon />}
                      sx={{ fontWeight: 600, flex: 1 }}
                    >
                      View Results
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => setDeleteDialog({ open: true, enhancementId: enhancement.id })}
                      sx={{ fontWeight: 600 }}
                    >
                      Delete
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {(!loading && enhancements.length === 0) && (
          <Alert severity="info" sx={{ mt: 4, fontWeight: 600 }}>
            No enhancements available. <Link to="/document-enhancer">Create your first enhancement</Link>
          </Alert>
        )}

        <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, enhancementId: null })}>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography>Are you sure you want to delete this enhancement? This action cannot be undone.</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog({ open: false, enhancementId: null })}>Cancel</Button>
            <Button onClick={handleDelete} color="error" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
}

function EnhancementDetail() {
  const { id } = useParams();
  const [enhancement, setEnhancement] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEnhancement = async () => {
      try {
        const response = await axios.get(`/scanner/enhancements/${id}/`);
        setEnhancement(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch enhancement.');
        setLoading(false);
      }
    };

    fetchEnhancement();

    // Poll for updates if enhancement is not complete
    const interval = setInterval(() => {
      if (enhancement && !enhancement.enhanced_text) {
        fetchEnhancement();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, enhancement]);

  if (loading) return <LinearProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!enhancement) return null;

  const isComplete = enhancement.enhanced_text;

  return (
    <Container maxWidth="xl" sx={{ minHeight: '70vh' }}>
      <Box p={0}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/enhancement-list')}
          sx={{ mb: 3, fontWeight: 600 }}
          color="secondary"
          variant="outlined"
        >
          Back to Enhancement List
        </Button>

        <Paper elevation={6} sx={{ p: 4, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(90deg, #ffffffff 0%, #d1d1d1ff 100%)' }}>
          <Typography variant="h4" color="primary" fontWeight={700} gutterBottom>
            Document Enhancement Results
          </Typography>

          {!isComplete && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <LinearProgress sx={{ flexGrow: 1, height: 6, borderRadius: 3 }} />
                <Typography variant="body2">Enhancing...</Typography>
              </Box>
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Original Text */}
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DescriptionIcon color="primary" />
                  Original Text
                </Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                  {enhancement.original_text}
                </Typography>
              </Paper>
            </Grid>

            {/* Enhanced Text */}
            {isComplete && enhancement.enhanced_text && (
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircleIcon color="success" />
                    Enhanced Text
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {enhancement.enhanced_text}
                  </Typography>
                </Paper>
              </Grid>
            )}

            {/* Errors Found */}
            {isComplete && enhancement.errors_found && enhancement.errors_found.length > 0 && (
              <Grid item xs={12}>
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="h6" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ErrorIcon color="warning" />
                      Errors Found ({enhancement.errors_found.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {enhancement.errors_found.map((error: any, index: number) => (
                        <Grid item xs={12} key={index}>
                          <Card variant="outlined" sx={{ p: 2 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                              <Chip label={error.type || 'Error'} color="warning" size="small" />
                            </Box>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Original:</strong> "{error.original}"
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Corrected:</strong> "{error.corrected}"
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {error.explanation}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              </Grid>
            )}

            {/* Enhancement Suggestions */}
            {isComplete && enhancement.enhancements && enhancement.enhancements.length > 0 && (
              <Grid item xs={12}>
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="h6" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <EditIcon color="primary" />
                      Enhancement Suggestions ({enhancement.enhancements.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {enhancement.enhancements.map((enh: any, index: number) => (
                        <Grid item xs={12} key={index}>
                          <Card variant="outlined" sx={{ p: 2 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                              <Chip label={enh.type || 'Enhancement'} color="primary" size="small" />
                            </Box>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Suggestion:</strong> {enh.suggestion}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {enh.explanation}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              </Grid>
            )}
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <GlobalStyles styles={{
        html: { height: '100%' },
        body: { margin: 0, minHeight: '250%', height: '220%', background: 'linear-gradient(45deg, #300047ff, #08000cff)' },
        '#root': { height: '100%' }
      }} />

      {/* Fixed Navbar */}
      <PaperNavbarFixed />

      {/* Independent Container Root */}
      <ContainerRoot>
        <Routes>
          <Route path="/upload" element={<UploadDocument />} />
          <Route path="/list" element={<DocumentList />} />
          <Route path="/detail/:id" element={<DocumentDetail />} />
          <Route path="/text-analysis" element={<TextAnalysis />} />
          <Route path="/document-evaluator" element={<DocumentEvaluator />} />
          <Route path="/analysis-list" element={<AnalysisList />} />
          <Route path="/evaluation-list" element={<EvaluationList />} />
          <Route path="/analysis/:id" element={<AnalysisDetail />} />
          <Route path="/evaluation/:id" element={<EvaluationDetail />} />
          <Route path="/document-enhancer" element={<DocumentEnhancer />} />
          <Route path="/enhancement-list" element={<EnhancementList />} />
          <Route path="/enhancement/:id" element={<EnhancementDetail />} />
          <Route path="*" element={<UploadDocument />} />
        </Routes>
      </ContainerRoot>
    </Router>
  );
}

export default App;
