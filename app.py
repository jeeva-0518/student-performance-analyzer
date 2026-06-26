import os
from flask import Flask, render_template, request, redirect, url_for, jsonify, flash
from werkzeug.utils import secure_filename
from analyzer import StudentAnalyzer

app = Flask(__name__)
app.secret_key = 'team6_student_performance_analyzer_secret_key'

# Configure upload folder
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
ALLOWED_EXTENSIONS = {'csv', 'xlsx', 'xls'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload size

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def landing():
    """Renders the clean, professional project landing page."""
    team_members = ["Jeevadharshni", "Dasarathan", "Jeeva", "Yahiya"]
    return render_template('landing.html', team_members=team_members)

@app.route('/upload', methods=['POST'])
def upload_file():
    """Handles dataset upload and redirects to dashboard."""
    if 'file' not in request.files:
        flash('No file part in the request')
        return redirect(request.url)
        
    file = request.files['file']
    if file.filename == '':
        flash('No selected file')
        return redirect(request.url)
        
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Store filepath in session or pass as parameter
        return redirect(url_for('dashboard', filename=filename))
    else:
        flash('Invalid file format. Please upload a CSV, XLS, or XLSX file.')
        return redirect(url_for('landing'))

@app.route('/dashboard')
def dashboard():
    """Loads analyzed student metrics and renders the analytics dashboard."""
    filename = request.args.get('filename')
    if not filename:
        return redirect(url_for('landing'))
        
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.exists(filepath):
        flash('File not found.')
        return redirect(url_for('landing'))
        
    try:
        analyzer = StudentAnalyzer(filepath)
        metrics = analyzer.calculate_metrics()
        students_data = analyzer.get_full_results()
        subject_cols = analyzer.subject_cols
        
        return render_template(
            'dashboard.html',
            filename=filename,
            metrics=metrics,
            students=students_data,
            subjects=subject_cols
        )
    except Exception as e:
        flash(f'Error analyzing file: {str(e)}')
        return redirect(url_for('landing'))

@app.route('/api/analyze/<filename>')
def api_analyze(filename):
    """API endpoint returning statistical results in JSON format for JS charting."""
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.exists(filepath):
        return jsonify({'error': 'File not found'}), 404
        
    try:
        analyzer = StudentAnalyzer(filepath)
        metrics = analyzer.calculate_metrics()
        students_data = analyzer.get_full_results()
        
        return jsonify({
            'success': True,
            'metrics': metrics,
            'students': students_data,
            'subjects': analyzer.subject_cols
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
