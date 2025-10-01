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
import EnhancementIcon from '@mui/icons-material/TipsAndUpdates';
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
      background: 'linear-gradient(90deg, #1976d2 0%, #21cbf3 100%)',
      p: 2
    }}
  >
    <Box display="flex" alignItems="center" justifyContent="space-between">
      <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: 1, color: '#ffffffff' }}>
        AI Exams
      </Typography>
      <Box>
        <Button sx={{ color: 'black' }} component={Link} to="/upload" startIcon={<UploadFileIcon />}>Upload</Button>
        <Button sx={{ color: 'black' }} component={Link} to="/list" startIcon={<ListAltIcon />}>Documents</Button>
        <Button sx={{ color: 'black' }} component={Link} to="/text-analysis" startIcon={<AnalyticsIcon />}>Document Comparison</Button>
        <Button sx={{ color: 'black' }} component={Link} to="/document-enhancer" startIcon={<EditIcon />}>Document Enhancer</Button>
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
          justifyContent: 'center'
        }}
      >
        <Typography variant="h4" color="primary" fontWeight={700} align="center" gutterBottom>
          Text Comparison
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 3, color: 'text.secondary' }}>
          Compare extracted text with correct reference text using AI.
        </Typography>

        <form onSubmit={handleAnalyze}>
          <Grid container spacing={4}>
            <Grid item xs={120} md={60}>
              <TextField
                label="Extracted Text"
                multiline
                rows={12}  // taller
                fullWidth
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                disabled={analyzing}
                placeholder="Paste the extracted text here..."
                InputProps={{
                  sx: { fontSize: '1rem', p: 4 } // bigger font + padding
                }}
              />
            </Grid>

            <Grid item xs={120} md={60}>
              <TextField
                label="Correct Reference Text"
                multiline
                rows={12} // taller
                fullWidth
                value={correctText}
                onChange={(e) => setCorrectText(e.target.value)}
                disabled={analyzing}
                placeholder="Paste the correct reference text here..."
                InputProps={{
                  sx: { fontSize: '1rem', p: 4 }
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

  const isComplete = analysis.analyzed_text && analysis.analyzed_text !== analysis.original_text;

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

        <Paper elevation={6} sx={{ p: 4, borderRadius: 4, boxShadow: 6, background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)' }}>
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
                  Extracted Text
                </Typography>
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
                    Correct Reference Text
                  </Typography>
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                    {analysis.correct_text}
                  </Typography>
                </Paper>
              </Grid>
            )}

            {/* Analyzed/Corrected Text */}
            <Grid item xs={12} md={analysis.correct_text ? 4 : 6}>
              <Paper variant="outlined" sx={{ p: 3, height: '400px', overflow: 'auto' }}>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AnalyticsIcon color="info" />
                  Analysis Result
                </Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                  {(analysis.correct_text && analysis.correct_text.trim() !== '') ? analysis.correct_text : (analysis.analyzed_text || 'Analysis in progress...')}
                </Typography>
              </Paper>
            </Grid>

            {/* Errors Found */}
            {isComplete && analysis.errors_found && analysis.errors_found.length > 0 && (
              <Grid item xs={12}>
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="h6" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ErrorIcon color="error" />
                      Errors Found ({analysis.errors_found.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {analysis.errors_found.map((error: any, index: number) => {
                        const isDifference = error.type.startsWith('difference-');
                        const chipColor = isDifference ? 'warning' : 'error';
                        const chipLabel = isDifference ? error.type.replace('difference-', '') : error.type;

                        return (
                          <Grid item xs={12} key={index}>
                            <Card variant="outlined" sx={{ p: 2 }}>
                              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                                <Chip label={chipLabel} color={chipColor} size="small" />
                              </Box>
                              {error.original && (
                                <Typography variant="body2" sx={{ mb: 1 }}>
                                  <strong>Extracted:</strong> "{error.original}"
                                </Typography>
                              )}
                              {error.corrected && (
                                <Typography variant="body2" sx={{ mb: 1 }}>
                                  <strong>Correct:</strong> "{error.corrected}"
                                </Typography>
                              )}
                              <Typography variant="body2" color="text.secondary">
                                {error.explanation}
                              </Typography>
                            </Card>
                          </Grid>
                        );
                      })}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              </Grid>
            )}

            {/* Enhancements */}
            {isComplete && analysis.enhancements && analysis.enhancements.length > 0 && (
              <Grid item xs={12}>
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="h6" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <EnhancementIcon color="info" />
                      Enhancement Suggestions ({analysis.enhancements.length})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {analysis.enhancements.map((enhancement: any, index: number) => (
                        <Grid item xs={12} key={index}>
                          <Card variant="outlined" sx={{ p: 2 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                              <Chip label={enhancement.type} color="info" size="small" />
                            </Box>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              <strong>Suggestion:</strong> {enhancement.suggestion}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {enhancement.explanation}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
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
                background: 'linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%)', 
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
          setEnhancedText(res.data.enhanced_text || '');
          setErrorsFound(res.data.errors_found || []);
          setEnhancements(res.data.enhancements || []);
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
      <Card sx={{ mb: 3, backgroundColor: 'white', boxShadow: 3, borderRadius: 2 }}>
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

function App() {
  return (
    <Router>
      <ScrollToTop />
      <GlobalStyles styles={{
        html: { height: '100%' },
        body: { margin: 0, minHeight: '250%', height: '220%', background: 'linear-gradient(135deg, #43cea2 0%, #185a9d 100%)' },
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
          <Route path="/analysis-list" element={<AnalysisList />} />
          <Route path="/analysis/:id" element={<AnalysisDetail />} />
          <Route path="/document-enhancer" element={<DocumentEnhancer />} />
          <Route path="*" element={<UploadDocument />} />
        </Routes>
      </ContainerRoot>
    </Router>
  );
}

export default App;
