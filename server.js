//const
//dokoncz
const express = require('express')
const app = express()
const PORT = 3000
const path = require('path')
const fs = require('fs')
const hbs = require('express-handlebars')
const formidable = require('formidable')
const SVG_IMAGE = ['css', 'html', 'jpg', 'png', 'txt']
let current_path = ''
const archiver = require('archiver')
const { json } = require('body-parser')

const htmlTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Document</title>
</head>
<body>
    <h1>Hello World!</h1>
</body>
</html>
`

const cssTemplate = `
*{
	margin:0;
	padding:0; 
	box-sizing: border-box;
}
`

const jsonTemplate = `
  "user": {
    "id": 123,
    "name": "Jan Kowalski",
    "emails": 
	[
		"jan.kowalski@example.com",
		"jan.kowalski@example.pl",
	],
    "isActive": true
  },
`
const effects = [
    { name: "grayscale" },
    { name: "invert" },
    { name: "sepia" }
]

app.use(
	express.urlencoded({
		extended: true,
	})
)
app.use(express.json());
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views'))
app.engine(
	'hbs',
	hbs({
		defaultLayout: 'main.hbs',
		helpers: {
			getFileExtension: function (filename) {
				if (SVG_IMAGE.includes(filename.split('.').pop())) return filename.split('.').pop()
				else return 'new-file'
			},
		},
	})
)
app.set('view engine', 'hbs')
app.get('/', function (req, res) {
	res.redirect('/filemanager')
})
//do cz 2 mopzna dpdac po kolei do linku i na podstawie tego wyswietlac genialne

app.get('/filemanager', function (req, res) {
	let dirPath = ''
	let currentPath = ''
	if (req.query.name != undefined) {
		current_path = req.query.name
		dirPath = path.join(__dirname, 'files', req.query.name)
		currentPath = req.query.name
	} else {
		dirPath = path.join(__dirname, 'files')
		currentPath = ''
	}

	fs.readdir(dirPath, (err, files) => {
		if (err) {
			console.error(err)
			return res.render('error.hbs')
		}

		const isDirectory = []
		const noDirectory = []

		if (files.length === 0) {
			const parts = currentPath.split('/')
			const paths = []
			let currentPathPart = ''

			for (let i = 1; i < parts.length; i++) {
				currentPathPart += (i === 0 ? '' : '/') + parts[i]
				paths.push({ name: parts[i], path: currentPathPart })
			}
			return res.render('filemanager.hbs', {
				folders: isDirectory,
				files: noDirectory,
				root: currentPath.replace(/\/{2,}/g, '/'),
				paths: paths,
			})
		}

		let completed = 0

		files.forEach(file => {
			fs.lstat(path.join(dirPath, file), (err, stats) => {
				if (err) {
					console.error(err)
					return res.status(500).send('Błąd serwera')
				}

				if (stats.isDirectory()) {
					isDirectory.push(file)
				} else {
					noDirectory.push(file)
				}
				completed++
				if (completed == files.length) {
					const parts = currentPath.split('/')
					const paths = []
					let currentPathPart = ''

					for (let i = 1; i < parts.length; i++) {
						currentPathPart += (i === 0 ? '' : '/') + parts[i]
						paths.push({ name: parts[i], path: currentPathPart })
					}
					const context = {
						folders: isDirectory,
						files: noDirectory,
						root: currentPath.replace(/\/{2,}/g, '/'),
						paths: paths,
					}
					// console.log(context)
					res.render('filemanager.hbs', context)
				}
			})
		})
	})
})

app.post('/addFolder', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const baseName = req.body.name
	let folderName = baseName
	let folderPath = path.join(basePath, req.body.root, folderName)
	let counter = 1

	while (fs.existsSync(folderPath)) {
		folderName = `${baseName}(${counter})`
		folderPath = path.join(basePath, req.body.root, folderName)
		counter++
	}

	fs.mkdir(folderPath, err => {
		if (err) throw err
	})

	res.redirect(`/filemanager?name=${req.body.root}`)
})
app.get('/deleteFolder', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.rm(filepath, { recursive: true }, err => {
			// <--- recursive żeby folder z plikami też się usunął
			if (err) throw err
			// console.log('Folder usunięty')
		})
	}
	const redirectPath = path.dirname(req.query.name)
	//mozna to lepeij
	if (current_path.length === 1) {
		res.redirect(`/filemanager`)
	} else {
		console.log('xcd' + current_path)
		res.redirect(`/filemanager?name=${redirectPath}`)
	}
})
app.get('/deleteFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	// console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.unlink(filepath, err => {
			if (err) throw err
			// console.log('Plik usunięty')
		})
	}
	const redirectPath = path.dirname(req.query.name)
	//mozna to lepeij
	if (current_path.length === 1) {
		res.redirect(`/filemanager`)
		// console.log('NIE WIEM' + redirectPath)
	} else {
		console.log(redirectPath)
		res.redirect(`/filemanager?name=${redirectPath}`)
	}
})

app.get('/downloadFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)

	if (fs.existsSync(filepath)) {
		res.download(filepath, err => {
			if (err) {
				console.error('Błąd podczas pobierania pliku:', err)
				return res.status(500).send('Błąd podczas pobierania pliku.')
			}
		})
	} else {
		res.status(404).send('Plik nie istnieje.')
	}
})
app.get('/zipFolder', (req, res) => {
	const folderPath = path.join(__dirname, 'files', req.query.name)

	if (fs.existsSync(folderPath) && fs.lstatSync(folderPath).isDirectory()) {
		res.setHeader('Content-Type', 'application/zip')
		res.setHeader('Content-Disposition', `attachment; filename="${req.query.name}.zip"`)

		const archive = archiver('zip', {
			zlib: { level: 9 },
		})

		archive.on('end', function () {
			console.log('Zakończono generowanie ZIP')
		})

		archive.on('error', function (err) {
			console.error('Błąd podczas archiwizacji:', err)
			return res.status(500).send('Błąd podczas tworzenia archiwum ZIP.')
		})

		archive.pipe(res)

		archive.directory(folderPath, false)

		archive.finalize()
	} else {
		res.status(404).send('Folder nie istnieje.')
	}
})

app.post('/uploadFiles', (req, res) => {
	console.log(current_path)
	// let uploadDir = path.join(__dirname, 'files')
	const uploadDir = path.join(__dirname, 'files', current_path)
	console.log('current' + current_path)
	// if (current_path.length === 1) {
	// 	uploadDir = path.join(__dirname, 'files')
	// }
	// else {
	// }

	let form = new formidable.IncomingForm()
	form.uploadDir = uploadDir
	form.keepExtensions = true
	form.multiples = true

	form.on('fileBegin', (field, file) => {
		let originalName = file.name
		let filePath = path.join(uploadDir, originalName)

		if (fs.existsSync(filePath)) {
			const ext = path.extname(originalName)
			const nameWithoutExt = path.basename(originalName, ext)
			let counter = 1

			while (fs.existsSync(path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`))) {
				counter++
			}

			file.path = path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`)
		} else {
			file.path = filePath
		}
	})

	form.parse(req, function (err, fields, files) {
		if (err) {
			console.error('Błąd podczas uploadu:', err)
			return res.status(500).json({ error: 'Błąd podczas uploadu pliku.' })
		}
		// console.log('Przesłane pola:', fields)
		// console.log('Przesłane pliki:', files)
		res.redirect(`/filemanager?name=${current_path}`)
	})
})

app.post('/addFile', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const baseName = req.body.name + req.body.extension
	//jebnij consty css html oraz json

	const ext = path.extname(baseName)
	const nameWithoutExt = path.basename(baseName, ext)

	let fileName = baseName
	let filePath = path.join(basePath, req.body.root, fileName)
	let counter = 1

	while (fs.existsSync(filePath)) {
		fileName = `${nameWithoutExt}(${counter})${ext}`
		filePath = path.join(basePath, req.body.root, fileName)
		counter++
	}

	fs.writeFile(filePath, addContent(req.body.extension), err => {
		if (err) throw err
		// console.log('Plik zapisany:', fileName)
	})

	res.redirect(`/filemanager?name=${req.body.root}`)
})

app.post('/renameFolder', (req, res) => {
	const basePath = path.join(__dirname, 'files')
	const root = req.body.root
	const newFolderName = req.body.name

	const oldPath = path.join(basePath, root)
	const parentPath = path.dirname(root)
	const newPath = path.join(basePath, parentPath, newFolderName)

	if (!fs.existsSync(newPath)) {
		fs.rename(oldPath, newPath, err => {
			if (err) {
				console.error(err)
				return res.status(500).send('Błąd podczas zmiany nazwy folderu')
			}
			const redirect = `/filemanager?name=${parentPath.replace(/\/{2,}/g, '/')}/${newFolderName}`
			// console.log(redirect)
			// console.log(redirect.replace(/\/{2,}/g, '/'))
			res.redirect(redirect.replace(/\/{2,}/g, '/'))
		})
	} else {
		res.status(400).send('Folder o podanej nazwie już istnieje')
	}
})

app.get('/showfile', function (req, res) {

	const filepath = path.join('files', req.query.name)
	// context = {}

	fs.readFile(path.join('.', filepath), (err, data) => {
		if (err) throw err
		// console.log(data.toString())
		if(filepath.slice(-3) === "jpg" || filepath.slice(-3) === "png"){
			console.log("jest to grafika")
			const context = {
				area: data.toString(),
				effects: effects, 
				root: req.query.name.replace(/\/{2,}/g, '/'),
				path: req.query.name.replace(/\/[^\/]*$/, ''),
			}
			res.render('image.hbs', context)
		}else{
			const context = {
				area: data.toString(),
				root: req.query.name.replace(/\/{2,}/g, '/'),
				path: req.query.name.replace(/\/[^\/]*$/, ''),
			}
			console.log(context.root);
			res.render('edytor.hbs', context)
		}


	})

	// context = ''
})

app.post('/updateFile', function(req, res){
	const filepath2 = path.join(__dirname, "files", req.body.root)
	console.log(req.body.root);
	fs.writeFile(filepath2, req.body.textarea,  (err)=> {
		if (err) throw err
		console.log("plik nadpisany");
	})
	const lastDotIndex = req.body.root.lastIndexOf(".");
	const extension = req.body.root.substring(lastDotIndex + 1);
	// res.redirect(`/filemanager?name=${req.body.root}`)
	res.send(`${extension} file changed!!!`)
})
//rname file as same as folder
//getConfig
//updateConfig


app.get('/getConfig', function(req, res) {
	const path = require('path');
const configPath = path.join(__dirname, 'config.json');
    fs.readFile(configPath, 'utf8', (err, data) => {
        if (err) {
            console.error('Błąd odczytu config.json:', err);
            return res.status(500).json({ error: 'Błąd serwera' });
        }
        try {
            const json = JSON.parse(data);
            res.json(json);
        } catch (parseErr) {
            console.error('Błąd parsowania JSON:', parseErr);
            res.status(500).json({ error: 'Błąd parsowania config' });
        }
    });
});

app.post('/postConfig', function(req, res) {
    const newConfig = req.body; // zakładamy, że wysłano JSON w body
	const path = require('path');
	const configPath = path.join(__dirname, 'config.json');	
    fs.writeFile(configPath, JSON.stringify(newConfig, null, 2), 'utf8', (err) => {
        if (err) {
            console.error('Błąd zapisu config.json:', err);
            return res.status(500).json({ error: 'Błąd zapisu pliku' });
        }
        res.json({ message: 'Config zapisany pomyślnie' });
    });
});
app.post('/renameFile', (req, res) => {
	const basePath = path.join(__dirname, 'files');

	const fullOldPath = path.join(basePath, req.body.root);  // np. 'folder1/plik.html'
	const oldName = path.basename(fullOldPath); 
	const parentFolder = path.dirname(fullOldPath);

	const newName = req.body.name;
	// const newExt = req.body.extension || path.extname(oldName);  
	const newExt = req.body.extension;  
	const fullNewName = newName + newExt;                   

	const newPath = path.join(parentFolder, fullNewName);  

    fs.rename(fullOldPath, newPath, err => {
        if (err) {
            console.error(err);
            return res.status(500).send('Błąd podczas zmiany nazwy pliku/folderu');
        }
        // Przekierowanie do folderu nadrzędnego (bez nazwy pliku)
        const redirectPath = parentFolder.replace(basePath, '');
        res.redirect(`/showfile?name=${redirectPath}/${fullNewName}`);
    });
});


app.get('*', function (req, res) {
	res.render('error.hbs')
})

// //to zawsze na końcu
app.listen(PORT, function () {
	console.log('start serwera na porcie ' + PORT)
})
// const PORT = 3000;

function addContent(extension) {
	// let content = ``;
	if (extension == '.html') return htmlTemplate
	else if (extension == '.css') return cssTemplate
	else if (extension == '.json') return jsonTemplate
	else return ``
}

// app.listen(PORT, '0.0.0.0', () => {
// 	console.log(`Serwer działa na porcie ${PORT}`)
// })